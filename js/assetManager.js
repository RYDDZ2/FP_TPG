/**
 * assetManager.js
 * High-detail 16-bit Pixel Art Sprite Generator & Asset Cache.
 * Native dimensions:
 *  - Environment tiles: 32x32
 *  - Orbs & UI icons: 16x16
 *  - Standard Troops & Enemies: 32x32
 *  - Large Enemies & Chapter Bosses: 48x48
 *  - Final Boss Malekith & VN Portraits: 64x64
 */
window.EF = window.EF || {};

window.EF.AssetManager = class AssetManager {
  constructor() {
    this.cache = new Map();
    this.externalImages = new Map();
    this.initSprites();
  }

  tryLoadExternal(key, path) {
    const img = new Image();
    img.onload = () => this.externalImages.set(key, img);
    img.onerror = () => {};
    img.src = path;
  }

  createPixelCanvas(w, h, drawFn) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, w, h);
    return c;
  }

  /**
   * Draws a pixel rectangle with an optional 1px dark outline pass helper.
   */
  px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /**
   * Adds a crisp 1px pixel-art outline around opaque pixels on a canvas.
   */
  applyOutline(canvas, outlineColor = '#120c1c') {
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext('2d');
    const img = ctx.getImageData(0, 0, w, h);
    const data = img.data;
    const toOutline = [];

    const isOpaque = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return false;
      return data[(y * w + x) * 4 + 3] > 20;
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (isOpaque(x, y)) continue;
        if (isOpaque(x - 1, y) || isOpaque(x + 1, y) || isOpaque(x, y - 1) || isOpaque(x, y + 1)) {
          toOutline.push([x, y]);
        }
      }
    }

    ctx.fillStyle = outlineColor;
    for (const [x, y] of toOutline) {
      ctx.fillRect(x, y, 1, 1);
    }
    return canvas;
  }

  drawMatrix(ctx, matrix, palette, scale = 1, ox = 0, oy = 0) {
    for (let y = 0; y < matrix.length; y++) {
      const row = matrix[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || !palette[ch]) continue;
        ctx.fillStyle = palette[ch];
        ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
      }
    }
  }

  getSprite(key) {
    if (this.externalImages.has(key)) return this.externalImages.get(key);
    return this.cache.get(key) || null;
  }

  initSprites() {
    this.buildOrbSprites();
    this.buildUiIcons();
    this.buildBiomeTiles();
    this.buildTroopSprites();
    this.buildEnemySprites();
    this.buildBossSprites();
    this.buildPortraitSprites();
  }

  // ==================== 16x16 ELEMENTAL ORBS ====================
  buildOrbSprites() {
    const elements = window.EF.CONFIG.ELEMENTS;
    for (const [id, el] of Object.entries(elements)) {
      const c = this.createPixelCanvas(16, 16, (ctx) => {
        const m = [
          '.....oooooo.....',
          '...ooGGGGGGoo...',
          '..oGGCCCCCCGGoo.',
          '.oGGCCCCCCCCGGo.',
          '.oGCCWWWWWCCCGGo',
          'oGCCWWSSWWCCCCGo',
          'oGCCWSWWWSCCCCGo',
          'oGCCCCCCCCCCCCGo',
          'oGCCCCCCCCCCCCGo',
          'oGCCCCCCDDDDCCGo',
          '.oGCCCCDDDDDDGo.',
          '.oGGCCDDDDDDGGo.',
          '..ooGGDDDDGGoo..',
          '....ooGGGGoo....',
          '......oooo......',
          '................'
        ];
        this.drawMatrix(ctx, m, {
          o: '#120c1c',
          C: el.color,
          G: el.glow,
          D: this.shadeHex(el.color, -45),
          S: el.glow,
          W: '#ffffff'
        }, 1, 0, 1);
      });
      this.cache.set(`orb_${id}`, c);
    }
  }

  // ==================== 16x16 UI ICONS ====================
  buildUiIcons() {
    this.cache.set('icon_heart', this.createPixelCanvas(16, 16, (ctx) => {
      const m = [
        '................',
        '..oooo....oooo..',
        '.oRRRRo..oRRRRo.',
        'oRWWWRRoORRRRRRo',
        'oRWWWRRRRRRRRRDo',
        'oRRRRRRRRRRRRRDo',
        'oRRRRRRRRRRRRDDo',
        '.oRRRRRRRRRRDDo.',
        '..oRRRRRRRRDDo..',
        '...oRRRRRRDDo...',
        '....oRRRRDDo....',
        '.....oRRDDo.....',
        '......oRDo......',
        '.......oo.......',
        '................',
        '................'
      ];
      this.drawMatrix(ctx, m, { o: '#190810', R: '#ff4d6d', W: '#ffc2cf', D: '#a4133c' }, 1, 0, 1);
    }));

    this.cache.set('icon_gold', this.createPixelCanvas(16, 16, (ctx) => {
      const m = [
        '....oooooooo....',
        '..ooGGGGGGGGoo..',
        '.oGGYYYYYYYYGGo.',
        '.oGYWWGGGGYYGGo.',
        'oGYWGGDDDDGGYYGo',
        'oGYWGDGGGGDGYYGo',
        'oGYWGDGGGGDGYYGo',
        'oGYWGDGGGGDGYYGo',
        'oGYWGDGGGGDGYYGo',
        'oGYYGDDDDDDGYYGo',
        '.oGYYYYYYYYYYGo.',
        '.oGGDDDDDDDDGGo.',
        '..ooDDDDDDDDoo..',
        '....oooooooo....'
      ];
      this.drawMatrix(ctx, m, { o: '#241405', G: '#ffd866', Y: '#f59f00', D: '#a6630a', W: '#fff9db' }, 1, 0, 1);
    }));
  }

  // ==================== 32x32 BIOME ENVIRONMENT TILES ====================
  buildBiomeTiles() {
    const biomes = {
      forest: { base: '#21452a', light: '#2f613b', dark: '#17301d', detail1: '#498c50', detail2: '#3a543e' },
      snow: { base: '#9ac2d9', light: '#bce0f5', dark: '#739cb5', detail1: '#eaf7ff', detail2: '#557994' },
      volcano: { base: '#381e1c', light: '#4d2a27', dark: '#241110', detail1: '#e85d25', detail2: '#5e4c4a' },
      storm: { base: '#232b4a', light: '#303b66', dark: '#181e36', detail1: '#6e84db', detail2: '#465285' },
      void: { base: '#1a1029', light: '#281840', dark: '#11091c', detail1: '#8e35d1', detail2: '#48246e' }
    };

    for (const [biome, c] of Object.entries(biomes)) {
      this.cache.set(`tile_${biome}`, this.createPixelCanvas(32, 32, (ctx) => {
        this.px(ctx, 0, 0, 32, 32, c.base);
        // Brick/earth variation patches
        this.px(ctx, 2, 2, 7, 4, c.light);
        this.px(ctx, 18, 6, 8, 5, c.dark);
        this.px(ctx, 6, 17, 9, 5, c.dark);
        this.px(ctx, 20, 21, 8, 6, c.light);
        // Pixel flora / cracks / runes
        this.px(ctx, 4, 3, 2, 1, c.detail1);
        this.px(ctx, 5, 2, 1, 2, c.detail1);
        this.px(ctx, 23, 23, 2, 2, c.detail1);
        this.px(ctx, 13, 12, 3, 1, c.detail2);
        this.px(ctx, 14, 13, 2, 1, c.detail2);
        this.px(ctx, 26, 14, 2, 2, c.detail2);
      }));
    }
  }

  // ==================== 32x32 TROOP SPRITES (Lv.1-4) ====================
  buildTroopSprites() {
    const specs = {
      archer: {
        hood: '#2f6e3e', hoodHi: '#56b36a', cloak: '#234f2e', cloakHi: '#3d854e',
        skin: '#f5c79e', skinSh: '#d49a6a', boots: '#5c381c', accent: '#ffd866', weapon: 'bow'
      },
      mage: {
        hood: '#a82820', hoodHi: '#e85035', cloak: '#731919', cloakHi: '#c43b2b',
        skin: '#f5c79e', skinSh: '#d49a6a', boots: '#3d1614', accent: '#ffd166', weapon: 'fireStaff'
      },
      iceMage: {
        hood: '#2366ba', hoodHi: '#6ed4ff', cloak: '#18427d', cloakHi: '#378fe0',
        skin: '#f4d9c6', skinSh: '#c9a997', boots: '#162b52', accent: '#d8f7ff', weapon: 'iceStaff'
      },
      cannonKnight: {
        hood: '#6a738f', hoodHi: '#b4bfd9', cloak: '#3f465c', cloakHi: '#858fa8',
        skin: '#222430', skinSh: '#171821', boots: '#2f3342', accent: '#e6b84c', weapon: 'cannon', helmet: true
      },
      windRanger: {
        hood: '#228c5c', hoodHi: '#62f2a2', cloak: '#165e3d', cloakHi: '#34b878',
        skin: '#f5c79e', skinSh: '#d49a6a', boots: '#2b4f3a', accent: '#d6ffea', weapon: 'windBow'
      },
      thunderMage: {
        hood: '#662ec4', hoodHi: '#b982ff', cloak: '#3f1a82', cloakHi: '#8a4cf0',
        skin: '#f5c79e', skinSh: '#d49a6a', boots: '#281054', accent: '#fde047', weapon: 'thunderStaff'
      }
    };

    for (const [id, s] of Object.entries(specs)) {
      for (let lv = 1; lv <= 4; lv++) {
        for (let frame = 0; frame < 2; frame++) {
          const c = this.createPixelCanvas(32, 32, (ctx) => {
            const bob = frame === 1 ? -1 : 0;

            // Level 3-4 ground aura rune
            if (lv >= 3) {
              this.px(ctx, 6, 27, 20, 3, lv === 4 ? 'rgba(255,216,102,0.45)' : 'rgba(160,196,255,0.35)');
            }

            // Legs & Boots
            const stride = frame === 1 ? 1 : 0;
            this.px(ctx, 11 - stride, 24, 4, 5, s.boots);
            this.px(ctx, 17 + stride, 24, 4, 5, s.boots);
            this.px(ctx, 10 - stride, 27, 5, 2, '#291c14');
            this.px(ctx, 17 + stride, 27, 5, 2, '#291c14');

            // Cloak / Armor torso
            this.px(ctx, 10, 15 + bob, 12, 10, s.cloak);
            this.px(ctx, 12, 16 + bob, 8, 8, s.cloakHi);
            // Belt & buckle
            this.px(ctx, 10, 21 + bob, 12, 2, '#362319');
            this.px(ctx, 15, 21 + bob, 2, 2, s.accent);

            // Pauldrons (wider on higher level!)
            const pExtra = lv >= 2 ? 1 : 0;
            this.px(ctx, 8 - pExtra, 15 + bob, 3 + pExtra, 4, lv >= 3 ? '#ffd866' : s.hoodHi);
            this.px(ctx, 21, 15 + bob, 3 + pExtra, 4, lv >= 3 ? '#ffd866' : s.hoodHi);

            // Head / Hood / Helmet
            if (s.helmet) {
              this.px(ctx, 10, 6 + bob, 12, 10, s.hood);
              this.px(ctx, 11, 5 + bob, 10, 3, s.hoodHi);
              // Visor slit + plume
              this.px(ctx, 12, 10 + bob, 8, 3, '#171924');
              this.px(ctx, 13, 11 + bob, 2, 1, '#ffd866');
              this.px(ctx, 17, 11 + bob, 2, 1, '#ffd866');
              this.px(ctx, 14, 3 + bob, 4, 2, '#b83244');
            } else {
              // Hood / Wizard hat
              this.px(ctx, 10, 6 + bob, 12, 9, s.hood);
              this.px(ctx, 12, 4 + bob, 8, 3, s.hoodHi);
              if (id === 'mage' || id === 'iceMage' || id === 'thunderMage') {
                // Pointed mage hat brim & peak
                this.px(ctx, 14, 2 + bob, 4, 3, s.hoodHi);
                this.px(ctx, 8, 8 + bob, 16, 2, s.hood);
              }
              // Face
              this.px(ctx, 12, 9 + bob, 8, 6, s.skin);
              this.px(ctx, 12, 14 + bob, 8, 1, s.skinSh);
              // Eyes
              this.px(ctx, 13, 11 + bob, 2, 2, '#181224');
              this.px(ctx, 17, 11 + bob, 2, 2, '#181224');
              this.px(ctx, 13, 11 + bob, 1, 1, '#ffffff');
              this.px(ctx, 17, 11 + bob, 1, 1, '#ffffff');
            }

            // Tier Crown / Halo for Lv.2+
            if (lv >= 2) {
              const crownCol = lv === 2 ? '#d0d7eb' : lv === 3 ? '#ffd866' : '#f472b6';
              this.px(ctx, 13, 2 + bob, 6, 2, crownCol);
              if (lv >= 3) {
                this.px(ctx, 12, 1 + bob, 1, 2, crownCol);
                this.px(ctx, 15, 1 + bob, 2, 2, '#ffffff');
                this.px(ctx, 19, 1 + bob, 1, 2, crownCol);
              }
            }

            // Weapons (right hand side)
            const wx = frame === 1 ? 24 : 23;
            if (s.weapon === 'bow' || s.weapon === 'windBow') {
              const bowCol = s.weapon === 'windBow' ? '#62f2a2' : '#c98842';
              this.px(ctx, wx, 9 + bob, 2, 12, bowCol);
              this.px(ctx, wx - 1, 10 + bob, 1, 3, bowCol);
              this.px(ctx, wx - 1, 17 + bob, 1, 3, bowCol);
              this.px(ctx, wx - 2, 11 + bob, 1, 8, '#e8e2d5'); // string
              if (frame === 1) {
                this.px(ctx, wx - 1, 14 + bob, 6, 1, '#ffffff');
                this.px(ctx, wx + 4, 13 + bob, 2, 3, s.accent);
              }
            } else if (s.weapon === 'cannon') {
              // Heavy shoulder/hand cannon barrel
              this.px(ctx, 19, 15 + bob, 10, 6, '#363b4d');
              this.px(ctx, 20, 16 + bob, 8, 2, '#9aa5c4');
              this.px(ctx, 27, 14 + bob, 3, 8, '#545b73');
              if (frame === 1) {
                this.px(ctx, 29, 15 + bob, 3, 6, '#ff9f1c');
                this.px(ctx, 30, 16 + bob, 2, 4, '#fff7d6');
              }
            } else {
              // Magic Staff with glowing orb top
              this.px(ctx, wx, 9 + bob, 2, 17, '#704424');
              this.px(ctx, wx - 1, 6 + bob, 4, 4, s.hoodHi);
              this.px(ctx, wx, 7 + bob, 2, 2, s.accent);
              if (frame === 1) {
                this.px(ctx, wx - 2, 5 + bob, 6, 1, s.accent);
                this.px(ctx, wx - 2, 10 + bob, 6, 1, s.accent);
              }
            }
          });
          this.applyOutline(c, '#120c1c');
          this.cache.set(`troop_${id}_lv${lv}_f${frame}`, c);
        }
      }
    }
  }

  // ==================== 32x32 & 48x48 ENEMY SPRITES ====================
  buildEnemySprites() {
    const humanoids = {
      goblin: { skin: '#67a844', skinSh: '#44752b', armor: '#6e4726', armorHi: '#9c683b', eye: '#ff4242', ear: true },
      goblinArcher: { skin: '#548c3a', skinSh: '#396324', armor: '#2e5732', armorHi: '#48824e', eye: '#ffd866', ear: true, bow: true },
      orc: { skin: '#447535', skinSh: '#2b4d21', armor: '#687287', armorHi: '#9faac2', eye: '#ff6b35', tusks: true },
      skeletonWarrior: { skin: '#e6e0d4', skinSh: '#ada699', armor: '#5e5a54', armorHi: '#8a857d', eye: '#4cc9f0', skull: true },
      iceGoblin: { skin: '#74cbe8', skinSh: '#3d8cb0', armor: '#275382', armorHi: '#4a88c7', eye: '#ffffff', ear: true },
      fireOrc: { skin: '#ba3b22', skinSh: '#7a2011', armor: '#42201b', armorHi: '#ff7b3b', eye: '#fde047', tusks: true }
    };

    for (const [id, e] of Object.entries(humanoids)) {
      for (let frame = 0; frame < 2; frame++) {
        const c = this.createPixelCanvas(32, 32, (ctx) => {
          const bob = frame === 1 ? -1 : 0;
          const stride = frame === 1 ? 2 : 0;

          // Legs
          this.px(ctx, 11 - stride, 24, 4, 5, e.armor);
          this.px(ctx, 17 + stride, 24, 4, 5, e.armor);
          // Torso
          this.px(ctx, 10, 15 + bob, 12, 10, e.armor);
          this.px(ctx, 12, 16 + bob, 8, 7, e.armorHi);
          // Arms
          this.px(ctx, 7, 16 + bob, 3, 7, e.skin);
          this.px(ctx, 22, 16 + bob, 3, 7, e.skin);
          // Head
          this.px(ctx, 10, 6 + bob, 12, 9, e.skin);
          this.px(ctx, 11, 13 + bob, 10, 2, e.skinSh);
          if (e.ear) {
            this.px(ctx, 7, 8 + bob, 3, 3, e.skin);
            this.px(ctx, 22, 8 + bob, 3, 3, e.skin);
          }
          if (e.tusks) {
            this.px(ctx, 12, 13 + bob, 2, 2, '#fff8e7');
            this.px(ctx, 18, 13 + bob, 2, 2, '#fff8e7');
          }
          if (e.skull) {
            this.px(ctx, 12, 13 + bob, 8, 2, '#332f2c');
            this.px(ctx, 13, 13 + bob, 1, 2, '#e6e0d4');
            this.px(ctx, 16, 13 + bob, 1, 2, '#e6e0d4');
            this.px(ctx, 19, 13 + bob, 1, 2, '#e6e0d4');
          }
          // Eyes
          this.px(ctx, 12, 9 + bob, 2, 2, e.eye);
          this.px(ctx, 18, 9 + bob, 2, 2, e.eye);
          // Weapon
          if (e.bow) {
            this.px(ctx, 24, 11 + bob, 2, 10, '#8c5a2b');
          } else {
            this.px(ctx, 24, 10 + bob, 2, 10, '#a3adc2');
            this.px(ctx, 23, 18 + bob, 4, 2, '#5c3c22');
          }
        });
        this.applyOutline(c);
        this.cache.set(`enemy_${id}_f${frame}`, c);
      }
    }

    // 32x32 Elementals & Fast Units
    const elementals = {
      waterElemental: { main: '#3b82f6', hi: '#bae6fd', dark: '#1d4ed8', eye: '#ffffff' },
      fireElemental: { main: '#ff6b35', hi: '#fde047', dark: '#b91c1c', eye: '#ffffff' },
      windHarpy: { main: '#34c77b', hi: '#d6ffea', dark: '#176942', eye: '#fde047', winged: true },
      electricElemental: { main: '#a855f7', hi: '#fef08a', dark: '#581c87', eye: '#ffffff' },
      corruptedElemental: { main: '#9333ea', hi: '#f472b6', dark: '#3b0764', eye: '#ff2e93' }
    };

    for (const [id, el] of Object.entries(elementals)) {
      for (let frame = 0; frame < 2; frame++) {
        const c = this.createPixelCanvas(32, 32, (ctx) => {
          const floatY = frame === 1 ? -2 : 0;
          if (el.winged) {
            const wingY = frame === 1 ? 8 : 12;
            this.px(ctx, 3, wingY, 7, 7, el.hi);
            this.px(ctx, 22, wingY, 7, 7, el.hi);
            this.px(ctx, 5, wingY + 2, 5, 4, el.main);
            this.px(ctx, 22, wingY + 2, 5, 4, el.main);
          }
          // Swirling elemental core body
          this.px(ctx, 10, 6 + floatY, 12, 14, el.main);
          this.px(ctx, 12, 4 + floatY, 8, 4, el.hi);
          this.px(ctx, 8, 10 + floatY, 16, 8, el.main);
          this.px(ctx, 12, 18 + floatY, 8, 6, el.dark);
          this.px(ctx, 14, 24 + floatY, 4, 4, el.hi);
          // Glowing eyes
          this.px(ctx, 12, 11 + floatY, 3, 2, el.eye);
          this.px(ctx, 17, 11 + floatY, 3, 2, el.eye);
        });
        this.applyOutline(c);
        this.cache.set(`enemy_${id}_f${frame}`, c);
      }
    }

    // 32x32 Frost Wolf
    for (let frame = 0; frame < 2; frame++) {
      const c = this.createPixelCanvas(32, 32, (ctx) => {
        const stride = frame === 1 ? 2 : 0;
        this.px(ctx, 6, 13, 18, 9, '#73c6eb');
        this.px(ctx, 8, 12, 12, 4, '#d9f5ff');
        this.px(ctx, 19, 8, 9, 8, '#8ad8f5');
        this.px(ctx, 20, 5, 2, 4, '#d9f5ff'); // ears
        this.px(ctx, 24, 5, 2, 4, '#d9f5ff');
        this.px(ctx, 25, 11, 2, 2, '#ff4778'); // eye
        this.px(ctx, 3, 14 - stride, 4, 3, '#bceeff'); // tail
        this.px(ctx, 8 - stride, 21, 3, 6, '#3c7da6');
        this.px(ctx, 19 + stride, 21, 3, 6, '#3c7da6');
      });
      this.applyOutline(c);
      this.cache.set(`enemy_frostWolf_f${frame}`, c);
    }

    // 48x48 Large Enemies (Golems, Heavy Knights, Beasts)
    const largeUnits = {
      iceGolem: { main: '#3898d4', hi: '#bdf0ff', dark: '#1a4973', eye: '#ffffff', shape: 'golem' },
      flameKnight: { main: '#9c2828', hi: '#ff9f1c', dark: '#4a1212', eye: '#fde047', shape: 'knight' },
      lavaBeast: { main: '#b82e1d', hi: '#ff9f1c', dark: '#4f120b', eye: '#fde047', shape: 'beast' },
      thunderKnight: { main: '#573399', hi: '#c084fc', dark: '#291552', eye: '#fde047', shape: 'knight' },
      voidKnight: { main: '#311a57', hi: '#a855f7', dark: '#160929', eye: '#ff2e93', shape: 'knight' },
      voidBeast: { main: '#3d166e', hi: '#c084fc', dark: '#1a0733', eye: '#ff2e93', shape: 'beast' }
    };

    for (const [id, lu] of Object.entries(largeUnits)) {
      for (let frame = 0; frame < 2; frame++) {
        const c = this.createPixelCanvas(48, 48, (ctx) => {
          const bob = frame === 1 ? -2 : 0;
          const stride = frame === 1 ? 2 : 0;
          if (lu.shape === 'golem') {
            this.px(ctx, 12, 10 + bob, 24, 22, lu.main);
            this.px(ctx, 15, 6 + bob, 18, 6, lu.hi);
            this.px(ctx, 6, 14 + bob, 7, 16, lu.dark);
            this.px(ctx, 35, 14 + bob, 7, 16, lu.dark);
            this.px(ctx, 13 - stride, 32, 8, 10, lu.dark);
            this.px(ctx, 27 + stride, 32, 8, 10, lu.dark);
            this.px(ctx, 18, 14 + bob, 4, 3, lu.eye);
            this.px(ctx, 26, 14 + bob, 4, 3, lu.eye);
            this.px(ctx, 20, 22 + bob, 8, 6, lu.hi); // chest crystal
          } else if (lu.shape === 'knight') {
            this.px(ctx, 15, 6 + bob, 18, 13, lu.main);
            this.px(ctx, 17, 4 + bob, 14, 4, lu.hi);
            this.px(ctx, 12, 19 + bob, 24, 15, lu.dark);
            this.px(ctx, 15, 20 + bob, 18, 11, lu.main);
            this.px(ctx, 8, 17 + bob, 6, 8, lu.hi); // pauldrons
            this.px(ctx, 34, 17 + bob, 6, 8, lu.hi);
            this.px(ctx, 19, 11 + bob, 3, 2, lu.eye);
            this.px(ctx, 26, 11 + bob, 3, 2, lu.eye);
            this.px(ctx, 15 - stride, 34, 6, 9, lu.dark);
            this.px(ctx, 27 + stride, 34, 6, 9, lu.dark);
            this.px(ctx, 38, 10 + bob, 3, 22, lu.hi); // greatblade
          } else {
            // Massive Beast
            this.px(ctx, 8, 18 + bob, 28, 14, lu.main);
            this.px(ctx, 12, 16 + bob, 20, 5, lu.hi);
            this.px(ctx, 28, 11 + bob, 13, 12, lu.main);
            this.px(ctx, 29, 7 + bob, 3, 5, lu.hi); // horns
            this.px(ctx, 36, 7 + bob, 3, 5, lu.hi);
            this.px(ctx, 35, 15 + bob, 3, 3, lu.eye);
            this.px(ctx, 11 - stride, 32, 5, 10, lu.dark);
            this.px(ctx, 27 + stride, 32, 5, 10, lu.dark);
          }
        });
        this.applyOutline(c);
        this.cache.set(`enemy_${id}_f${frame}`, c);
      }
    }
  }

  // ==================== 48x48 CHAPTER BOSSES & 64x64 MALEKITH ====================
  buildBossSprites() {
    const chapterBosses = {
      bossWarlord: { main: '#57606f', hi: '#a4b0be', accent: '#ff6b35', skin: '#4e7a3d', eye: '#ff3b3b' },
      bossFrostMonarch: { main: '#1e4d8c', hi: '#7ee8fa', accent: '#ffffff', skin: '#7cc6eb', eye: '#ffffff' },
      bossMagmaColossus: { main: '#7a1c12', hi: '#ff7b3b', accent: '#fde047', skin: '#3b100c', eye: '#fde047' },
      bossTempestArchon: { main: '#4c1d95', hi: '#c084fc', accent: '#67e8f9', skin: '#7e6bc4', eye: '#fde047' }
    };

    for (const [id, b] of Object.entries(chapterBosses)) {
      const c = this.createPixelCanvas(48, 48, (ctx) => {
        // Crown & Horns
        this.px(ctx, 13, 4, 4, 8, b.accent);
        this.px(ctx, 31, 4, 4, 8, b.accent);
        this.px(ctx, 17, 6, 14, 4, b.hi);
        // Head
        this.px(ctx, 16, 10, 16, 11, b.skin);
        this.px(ctx, 19, 14, 3, 2, b.eye);
        this.px(ctx, 26, 14, 3, 2, b.eye);
        // Armored Torso & Cape
        this.px(ctx, 10, 21, 28, 16, b.main);
        this.px(ctx, 14, 22, 20, 12, b.hi);
        this.px(ctx, 21, 24, 6, 6, b.accent); // Boss Core
        // Huge Pauldrons
        this.px(ctx, 5, 19, 8, 9, b.hi);
        this.px(ctx, 35, 19, 8, 9, b.hi);
        // Boots
        this.px(ctx, 14, 37, 7, 8, b.main);
        this.px(ctx, 27, 37, 7, 8, b.main);
      });
      this.applyOutline(c, '#0b0612');
      this.cache.set(`boss_${id}`, c);
    }

    // 64x64 FINAL BOSS: MALEKITH, THE VOID SOVEREIGN
    const malekith = this.createPixelCanvas(64, 64, (ctx) => {
      // Sweeping Void Cloak
      this.px(ctx, 12, 24, 40, 32, '#1c0a38');
      this.px(ctx, 15, 26, 34, 28, '#2d1259');
      // Tall Void Crown Horns
      this.px(ctx, 17, 4, 5, 14, '#a855f7');
      this.px(ctx, 42, 4, 5, 14, '#a855f7');
      this.px(ctx, 21, 10, 22, 6, '#f472b6');
      this.px(ctx, 29, 6, 6, 6, '#fde047');
      // Face / Hood
      this.px(ctx, 22, 16, 20, 14, '#140626');
      this.px(ctx, 25, 21, 4, 3, '#ff2e93');
      this.px(ctx, 35, 21, 4, 3, '#ff2e93');
      // Spiked Void Pauldrons
      this.px(ctx, 6, 22, 12, 11, '#581c87');
      this.px(ctx, 46, 22, 12, 11, '#581c87');
      this.px(ctx, 8, 20, 8, 4, '#c084fc');
      this.px(ctx, 48, 20, 8, 4, '#c084fc');
      // Void Essence Core Chestplate
      this.px(ctx, 21, 30, 22, 18, '#3b0764');
      this.px(ctx, 27, 34, 10, 10, '#a855f7');
      this.px(ctx, 29, 36, 6, 6, '#ff2e93');
      this.px(ctx, 31, 38, 2, 2, '#ffffff');
      // Staff of Void Essence
      this.px(ctx, 54, 14, 3, 44, '#4c1d95');
      this.px(ctx, 51, 8, 9, 9, '#c084fc');
      this.px(ctx, 53, 10, 5, 5, '#ff2e93');
      // Greaves
      this.px(ctx, 21, 49, 8, 11, '#240b47');
      this.px(ctx, 35, 49, 8, 11, '#240b47');
    });
    this.applyOutline(malekith, '#07020d');
    this.cache.set('boss_malekith', malekith);
  }

  // ==================== 64x64 VISUAL NOVEL PORTRAITS ====================
  buildPortraitSprites() {
    const portraits = {
      commander: { bg: '#182442', hair: '#2e4a87', hairHi: '#5e88e6', skin: '#f5c79e', armor: '#3a668c', trim: '#ffd866', eye: '#1a1426' },
      lyra: { bg: '#18362a', hair: '#8c421f', hairHi: '#d4743b', skin: '#fce0c5', armor: '#2a7553', trim: '#ffd866', eye: '#1f5942' },
      sage: { bg: '#301a17', hair: '#b8b8cc', hairHi: '#f4f4ff', skin: '#edd0b7', armor: '#8c2a1f', trim: '#ffd866', eye: '#ff8c2b', beard: true },
      warlord: { bg: '#2b131b', hair: '#4b5563', hairHi: '#9ca3af', skin: '#4e7a3d', armor: '#374151', trim: '#d97706', eye: '#ff3b3b' },
      malekith: { bg: '#160524', hair: '#581c87', hairHi: '#a855f7', skin: '#3b176e', armor: '#240b47', trim: '#f472b6', eye: '#ff2e93', horns: true }
    };

    for (const [id, p] of Object.entries(portraits)) {
      const c = this.createPixelCanvas(64, 64, (ctx) => {
        this.px(ctx, 0, 0, 64, 64, p.bg);
        // Subtle radial frame border
        this.px(ctx, 2, 2, 60, 60, 'rgba(255,255,255,0.04)');
        // Shoulders & Armor
        this.px(ctx, 10, 44, 44, 20, p.armor);
        this.px(ctx, 16, 44, 32, 6, p.trim);
        // Hair back & top
        this.px(ctx, 16, 10, 32, 24, p.hair);
        this.px(ctx, 20, 8, 24, 6, p.hairHi);
        if (p.horns) {
          this.px(ctx, 12, 4, 6, 14, '#a855f7');
          this.px(ctx, 46, 4, 6, 14, '#a855f7');
        }
        // Face
        this.px(ctx, 20, 18, 24, 24, p.skin);
        // Eyes & Brows
        this.px(ctx, 23, 26, 6, 4, '#ffffff');
        this.px(ctx, 35, 26, 6, 4, '#ffffff');
        this.px(ctx, 25, 26, 4, 4, p.eye);
        this.px(ctx, 37, 26, 4, 4, p.eye);
        this.px(ctx, 23, 24, 6, 2, p.hair);
        this.px(ctx, 35, 24, 6, 2, p.hair);
        // Mouth / Beard
        if (p.beard) {
          this.px(ctx, 22, 34, 20, 12, p.hairHi);
        } else {
          this.px(ctx, 28, 37, 8, 2, '#9e624d');
        }
      });
      this.cache.set(`portrait_${id}`, c);
    }
  }

  shadeHex(hex, amount) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
    const b = Math.max(0, Math.min(255, (num & 255) + amount));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }
};
