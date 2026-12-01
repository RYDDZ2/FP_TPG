/**
 * assetManager.js
 * High-Detail 16-bit Fantasy Pixel Art Asset Generator & Cache.
 * Native pixel dimensions (for 960x540 internal canvas, 1:1 sprite rendering):
 *  - Orbs & UI Icons: 24x24
 *  - Biome Terrain Variants: 64x64 (4 seamless variants per biome)
 *  - Placement Platforms: 44x36
 *  - Environmental Props: 32x36 to 56x64, Kingdom Gates: 64x72
 *  - Standard Troops (Lv.1-4, 2 frames): 48x48
 *  - Standard Enemies (2 frames): 48x48
 *  - Large Enemies (2 frames): 64x64
 *  - Chapter Bosses: 96x96 | Final Boss Malekith: 112x112
 *  - VN Portraits: 64x64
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

  px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  disc(ctx, cx, cy, rx, ry, color) {
    ctx.fillStyle = color;
    for (let dy = -ry; dy <= ry; dy++) {
      for (let dx = -rx; dx <= rx; dx++) {
        if ((dx * dx) / (rx * rx + 0.35) + (dy * dy) / (ry * ry + 0.35) <= 1) {
          ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
        }
      }
    }
  }

  poly(ctx, pts, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fill();
  }

  applyOutline(canvas, outlineColor = '#100a1a') {
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext('2d');
    const img = ctx.getImageData(0, 0, w, h);
    const data = img.data;
    const toOutline = [];

    const isOpaque = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return false;
      return data[(y * w + x) * 4 + 3] > 28;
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

  getSprite(key) {
    if (this.externalImages.has(key)) return this.externalImages.get(key);
    return this.cache.get(key) || null;
  }

  initSprites() {
    this.buildOrbSprites();
    this.buildUiIcons();
    this.buildBiomeTiles();
    this.buildPlacementPlatforms();
    this.buildEnvironmentProps();
    this.buildTroopSprites();
    this.buildEnemySprites();
    this.buildBossSprites();
    this.buildPortraitSprites();
  }

  // ==================== 24x24 ELEMENTAL ORBS ====================
  buildOrbSprites() {
    const elements = window.EF.CONFIG.ELEMENTS;
    for (const [id, el] of Object.entries(elements)) {
      const c = this.createPixelCanvas(24, 24, (ctx) => {
        const dark = this.shadeHex(el.color, -55);
        const mid = el.color;
        const hi = el.glow;
        this.disc(ctx, 12, 12, 9, 9, dark);
        this.disc(ctx, 11, 11, 8, 8, mid);
        this.disc(ctx, 9, 9, 5, 5, hi);
        this.disc(ctx, 8, 8, 2, 2, '#ffffff');
        // Elemental inner glyph
        if (id === 'fire') {
          this.px(ctx, 11, 7, 2, 7, '#fff3b0');
          this.px(ctx, 10, 10, 4, 4, '#ffea00');
        } else if (id === 'ice') {
          this.px(ctx, 11, 6, 2, 12, '#ffffff');
          this.px(ctx, 6, 11, 12, 2, '#ffffff');
        } else if (id === 'lightning') {
          this.px(ctx, 12, 6, 3, 4, '#ffffff');
          this.px(ctx, 10, 10, 5, 2, '#ffffff');
          this.px(ctx, 10, 12, 3, 5, '#fef08a');
        } else if (id === 'wind') {
          this.px(ctx, 8, 9, 8, 2, '#ffffff');
          this.px(ctx, 10, 13, 7, 2, '#d6ffea');
        } else if (id === 'water') {
          this.px(ctx, 8, 13, 8, 2, '#e0f2fe');
          this.px(ctx, 10, 10, 5, 2, '#ffffff');
        }
      });
      this.applyOutline(c, '#100a1a');
      this.cache.set(`orb_${id}`, c);
    }
  }

  // ==================== 24x24 UI ICONS ====================
  buildUiIcons() {
    const heart = this.createPixelCanvas(24, 24, (ctx) => {
      this.disc(ctx, 8, 9, 5, 5, '#e01e4a');
      this.disc(ctx, 16, 9, 5, 5, '#e01e4a');
      this.poly(ctx, [[3, 10], [21, 10], [12, 20]], '#c9184a');
      this.disc(ctx, 7, 8, 3, 3, '#ff6b8b');
      this.px(ctx, 6, 6, 2, 2, '#ffffff');
    });
    this.applyOutline(heart, '#1d070e');
    this.cache.set('icon_heart', heart);

    const gold = this.createPixelCanvas(24, 24, (ctx) => {
      this.disc(ctx, 12, 12, 9, 9, '#b86b07');
      this.disc(ctx, 12, 12, 7, 7, '#f59f00');
      this.disc(ctx, 11, 11, 6, 6, '#ffd866');
      this.px(ctx, 11, 7, 2, 10, '#fff9db');
      this.px(ctx, 9, 8, 2, 3, '#ffffff');
    });
    this.applyOutline(gold, '#241404');
    this.cache.set('icon_gold', gold);
  }

  // ==================== 64x64 MULTI-VARIANT BIOME TILES ====================
  buildBiomeTiles() {
    const biomes = {
      forest: { base: '#244729', mid: '#2c5731', light: '#3a6e3d', dark: '#1b361f', flower1: '#f9e076', flower2: '#f2798f', stone: '#5b686e' },
      snow: { base: '#8eb8d1', mid: '#9ec6de', light: '#c4e6f7', dark: '#729bb5', flower1: '#ffffff', flower2: '#7ee8fa', stone: '#526b82' },
      volcano: { base: '#331c1a', mid: '#3d2220', light: '#4d2b28', dark: '#241211', flower1: '#ff6b35', flower2: '#ffd166', stone: '#544647' },
      storm: { base: '#212947', mid: '#2a3459', light: '#374473', dark: '#171d36', flower1: '#7ee8fa', flower2: '#c084fc', stone: '#4c5782' },
      void: { base: '#180e26', mid: '#211336', light: '#2f1b4d', dark: '#10081c', flower1: '#c084fc', flower2: '#f472b6', stone: '#432863' }
    };

    for (const [biome, b] of Object.entries(biomes)) {
      for (let v = 0; v < 4; v++) {
        const c = this.createPixelCanvas(64, 64, (ctx) => {
          this.px(ctx, 0, 0, 64, 64, b.base);

          // Soft organic ground patches (no harsh squares)
          const seed = v * 17 + 5;
          for (let i = 0; i < 7; i++) {
            const px = ((seed * (i + 3) * 19) % 52) + 6;
            const py = ((seed * (i + 5) * 23) % 52) + 6;
            this.disc(ctx, px, py, 5 + (i % 3), 3 + (i % 2), i % 2 === 0 ? b.mid : b.dark);
          }

          // Grass blades / frost wisps / ash cracks
          for (let i = 0; i < 10; i++) {
            const gx = ((v * 29 + i * 17) % 56) + 4;
            const gy = ((v * 31 + i * 21) % 56) + 4;
            this.px(ctx, gx, gy, 1, 3, b.light);
            this.px(ctx, gx + 2, gy + 1, 1, 2, b.light);
          }

          // Variant-specific natural micro-details
          if (v === 1) {
            // Wildflowers / Ember crystals / Mana shards
            this.px(ctx, 18, 22, 2, 2, b.flower1);
            this.px(ctx, 19, 23, 1, 1, '#ffffff');
            this.px(ctx, 44, 42, 2, 2, b.flower2);
            this.px(ctx, 45, 43, 1, 1, '#ffffff');
          } else if (v === 2) {
            // Small embedded pebbles
            this.disc(ctx, 28, 36, 3, 2, b.stone);
            this.px(ctx, 27, 35, 2, 1, b.light);
            this.disc(ctx, 48, 16, 2, 1, b.stone);
          } else if (v === 3) {
            // Clover / rune moss patch
            this.disc(ctx, 22, 46, 4, 2, b.light);
            this.px(ctx, 21, 45, 2, 1, b.flower1);
          }
        });
        this.cache.set(`tile_${biome}_${v}`, c);
      }
    }
  }

  // ==================== FANTASY PLACEMENT PLATFORMS (44x36) ====================
  buildPlacementPlatforms() {
    const mkPlatform = (borderCol, runeCol, innerCol) => {
      const c = this.createPixelCanvas(44, 36, (ctx) => {
        // Drop shadow
        this.disc(ctx, 22, 22, 19, 11, 'rgba(0,0,0,0.42)');
        // Beveled octagonal stone base
        this.poly(ctx, [[10, 7], [34, 7], [40, 14], [40, 24], [34, 31], [10, 31], [4, 24], [4, 14]], '#3f3554');
        this.poly(ctx, [[11, 8], [33, 8], [38, 14], [38, 22], [33, 28], [11, 28], [6, 22], [6, 14]], '#68598a');
        this.poly(ctx, [[12, 10], [32, 10], [36, 15], [36, 21], [32, 26], [12, 26], [8, 21], [8, 15]], innerCol);
        // Brass/Gold corner brackets
        this.px(ctx, 9, 8, 4, 3, borderCol);
        this.px(ctx, 31, 8, 4, 3, borderCol);
        this.px(ctx, 9, 25, 4, 3, borderCol);
        this.px(ctx, 31, 25, 4, 3, borderCol);
        // Engraved magical summoning ring
        ctx.strokeStyle = runeCol;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(22, 18, 10, 6, 0, 0, Math.PI * 2);
        ctx.stroke();
        this.px(ctx, 21, 17, 2, 2, runeCol);
      });
      this.applyOutline(c, '#110b1c');
      return c;
    };

    this.cache.set('slot_idle', mkPlatform('#d4a644', '#8e7ac2', '#2b223d'));
    this.cache.set('slot_hover', mkPlatform('#6ef3a5', '#8ce99a', '#264a3b'));
  }

  // ==================== ENVIRONMENTAL PROPS & CASTLE GATES ====================
  buildEnvironmentProps() {
    // Forest Oak Tree (56x64)
    const oak = this.createPixelCanvas(56, 64, (ctx) => {
      // Ground shadow
      this.disc(ctx, 28, 56, 16, 5, 'rgba(0,0,0,0.35)');
      // Gnarled Trunk & Roots
      this.px(ctx, 23, 38, 10, 18, '#54351b');
      this.px(ctx, 25, 38, 4, 18, '#7a502c');
      this.px(ctx, 20, 52, 5, 4, '#54351b');
      this.px(ctx, 31, 52, 5, 4, '#422813');
      // Lush Multi-Cluster Canopy
      this.disc(ctx, 28, 30, 20, 14, '#194722');
      this.disc(ctx, 18, 28, 11, 9, '#235e2d');
      this.disc(ctx, 37, 29, 11, 9, '#1e5227');
      this.disc(ctx, 28, 21, 16, 12, '#2d7a3a');
      this.disc(ctx, 24, 15, 11, 8, '#46a352');
      this.disc(ctx, 21, 12, 6, 4, '#70c96f');
      // Subtle leaf highlight clusters
      this.px(ctx, 16, 20, 3, 2, '#70c96f');
      this.px(ctx, 33, 18, 3, 2, '#57b560');
    });
    this.applyOutline(oak, '#0d1a10');
    this.cache.set('prop_forest_0', oak);

    // Mossy Boulder & Bush (44x36)
    const fRock = this.createPixelCanvas(44, 36, (ctx) => {
      this.disc(ctx, 20, 24, 12, 7, '#424b57');
      this.disc(ctx, 18, 21, 9, 6, '#647080');
      this.px(ctx, 13, 17, 6, 3, '#9aa6b8');
      // Flowering bush beside rock
      this.disc(ctx, 31, 25, 8, 6, '#1f592a');
      this.disc(ctx, 30, 23, 6, 4, '#368a44');
      this.px(ctx, 28, 21, 2, 2, '#ffd866');
      this.px(ctx, 33, 24, 2, 2, '#ff758f');
    });
    this.applyOutline(fRock, '#100d17');
    this.cache.set('prop_forest_1', fRock);

    // Snow Pine (48x64)
    const sPine = this.createPixelCanvas(48, 64, (ctx) => {
      this.disc(ctx, 24, 56, 13, 4, 'rgba(0,0,0,0.3)');
      this.px(ctx, 21, 44, 6, 12, '#52341b');
      for (let i = 0; i < 4; i++) {
        const y = 37 - i * 8;
        const w = 16 - i * 3;
        this.poly(ctx, [[24 - w, y + 8], [24, y - 4], [24 + w, y + 8]], '#234c69');
        this.poly(ctx, [[24 - w + 3, y + 4], [24, y - 4], [24 + w - 3, y + 4]], '#cceeff');
      }
    });
    this.applyOutline(sPine, '#0d1b29');
    this.cache.set('prop_snow_0', sPine);

    // Ice Crystal Spire (44x44)
    const sCrystal = this.createPixelCanvas(44, 44, (ctx) => {
      this.poly(ctx, [[16, 36], [22, 8], [28, 36]], '#0284c7');
      this.poly(ctx, [[18, 36], [22, 10], [25, 36]], '#7dd3fc');
      this.poly(ctx, [[8, 36], [13, 18], [18, 36]], '#38bdf8');
      this.poly(ctx, [[26, 36], [32, 20], [36, 36]], '#0369a1');
      this.px(ctx, 21, 13, 2, 12, '#ffffff');
    });
    this.applyOutline(sCrystal, '#0d1f33');
    this.cache.set('prop_snow_1', sCrystal);

    // Volcano Magma Vent & Obsidian Crag
    const vVent = this.createPixelCanvas(48, 44, (ctx) => {
      this.disc(ctx, 24, 28, 16, 10, '#2e2224');
      this.disc(ctx, 24, 24, 12, 7, '#4a3639');
      this.disc(ctx, 24, 21, 7, 4, '#ff6b35');
      this.disc(ctx, 24, 20, 4, 2, '#fde047');
    });
    this.applyOutline(vVent, '#120808');
    this.cache.set('prop_volcano_0', vVent);

    const vSpire = this.createPixelCanvas(44, 52, (ctx) => {
      this.poly(ctx, [[12, 44], [22, 8], [34, 44]], '#261b1e');
      this.poly(ctx, [[16, 44], [22, 12], [27, 44]], '#4a353b');
      this.px(ctx, 21, 20, 2, 16, '#ff6b35');
      this.px(ctx, 21, 24, 2, 6, '#fde047');
    });
    this.applyOutline(vSpire, '#120808');
    this.cache.set('prop_volcano_1', vSpire);

    // Storm Obelisk & Sky Crystal
    const stObelisk = this.createPixelCanvas(44, 56, (ctx) => {
      this.disc(ctx, 22, 48, 12, 4, 'rgba(0,0,0,0.35)');
      this.poly(ctx, [[14, 46], [17, 14], [22, 6], [27, 14], [30, 46]], '#394169');
      this.poly(ctx, [[17, 44], [19, 15], [22, 9], [24, 15], [25, 44]], '#5a67a3');
      this.px(ctx, 21, 16, 2, 18, '#67e8f9');
      this.px(ctx, 21, 22, 2, 6, '#fde047');
    });
    this.applyOutline(stObelisk, '#0c0f1f');
    this.cache.set('prop_storm_0', stObelisk);
    this.cache.set('prop_storm_1', sCrystal);

    // Void Spire
    const vdSpire = this.createPixelCanvas(44, 56, (ctx) => {
      this.disc(ctx, 22, 48, 12, 4, 'rgba(0,0,0,0.45)');
      this.poly(ctx, [[13, 46], [18, 12], [22, 5], [26, 12], [31, 46]], '#261142');
      this.poly(ctx, [[17, 44], [20, 14], [22, 8], [24, 14], [26, 44]], '#4c1d95');
      this.px(ctx, 21, 16, 2, 16, '#f472b6');
      this.px(ctx, 21, 20, 2, 4, '#ffffff');
    });
    this.applyOutline(vdSpire, '#090312');
    this.cache.set('prop_void_0', vdSpire);
    this.cache.set('prop_void_1', vdSpire);

    // Ornate Castle Kingdom Gate (64x72) per biome
    const gateColors = {
      forest: { stone: '#64748b', stoneHi: '#94a3b8', stoneDk: '#334155', banner: '#2e7a52', arch: '#60a5fa' },
      snow: { stone: '#64748b', stoneHi: '#cbd5e1', stoneDk: '#334155', banner: '#2563eb', arch: '#7ee8fa' },
      volcano: { stone: '#44403c', stoneHi: '#78716c', stoneDk: '#1c1917', banner: '#dc2626', arch: '#fb923c' },
      storm: { stone: '#4c5178', stoneHi: '#818cf8', stoneDk: '#272a45', banner: '#7c3aed', arch: '#67e8f9' },
      void: { stone: '#3b2459', stoneHi: '#7e30ba', stoneDk: '#1d0d30', banner: '#be185d', arch: '#f472b6' }
    };

    for (const [biome, g] of Object.entries(gateColors)) {
      const gate = this.createPixelCanvas(64, 72, (ctx) => {
        // Left & Right Turret Towers
        this.px(ctx, 4, 12, 18, 54, g.stone);
        this.px(ctx, 42, 12, 18, 54, g.stone);
        this.px(ctx, 6, 14, 6, 50, g.stoneHi);
        this.px(ctx, 44, 14, 6, 50, g.stoneHi);
        // Pointed Roofs
        this.poly(ctx, [[2, 14], [13, 3], [24, 14]], g.banner);
        this.poly(ctx, [[40, 14], [51, 3], [62, 14]], g.banner);
        // Center Keep Wall & Battlements
        this.px(ctx, 22, 20, 20, 46, g.stoneDk);
        this.px(ctx, 20, 16, 24, 8, g.stone);
        for (let bx = 20; bx <= 40; bx += 6) this.px(ctx, bx, 12, 4, 5, g.stoneHi);
        // Glowing Sanctuary Portal Arch
        this.disc(ctx, 32, 45, 9, 14, g.arch);
        this.px(ctx, 25, 45, 14, 21, g.arch);
        this.disc(ctx, 32, 47, 5, 10, '#e0f2fe');
        this.px(ctx, 29, 44, 6, 20, '#ffffff');
        // Royal Hanging Banners
        this.px(ctx, 10, 26, 6, 16, g.banner);
        this.px(ctx, 48, 26, 6, 16, g.banner);
        this.px(ctx, 12, 30, 2, 4, '#ffd866');
        this.px(ctx, 50, 30, 2, 4, '#ffd866');
      });
      this.applyOutline(gate, '#0d0816');
      this.cache.set(`gate_${biome}`, gate);
    }
  }

  // ==================== 48x48 TROOP SPRITES (Lv.1-4 WITH UPGRADED SILHOUETTES) ====================
  buildTroopSprites() {
    const specs = {
      archer: {
        hood: '#2c6e3b', hoodHi: '#57b86a', cloak: '#1f4d2b', tunic: '#42874c',
        skin: '#f5c79e', skinSh: '#cf9567', boots: '#5c381c', accent: '#ffd866', weapon: 'bow'
      },
      mage: {
        hood: '#a82820', hoodHi: '#f05435', cloak: '#6e1717', tunic: '#c43b2b',
        skin: '#f5c79e', skinSh: '#cf9567', boots: '#3d1614', accent: '#ffd166', weapon: 'fireStaff', hat: true
      },
      iceMage: {
        hood: '#1f64b8', hoodHi: '#6ed4ff', cloak: '#153d75', tunic: '#2c7ad6',
        skin: '#f4d9c6', skinSh: '#c4a290', boots: '#162b52', accent: '#e0faff', weapon: 'iceStaff', hat: true
      },
      cannonKnight: {
        hood: '#6a738f', hoodHi: '#bcc6e0', cloak: '#3b4257', tunic: '#7d88a6',
        skin: '#1c1e29', skinSh: '#12131c', boots: '#2b2f3d', accent: '#ffd866', weapon: 'cannon', helmet: true
      },
      windRanger: {
        hood: '#1e8a58', hoodHi: '#62f2a2', cloak: '#135738', tunic: '#2cb374',
        skin: '#f5c79e', skinSh: '#cf9567', boots: '#284a36', accent: '#d6ffea', weapon: 'windBow'
      },
      thunderMage: {
        hood: '#632bc2', hoodHi: '#c084fc', cloak: '#3a167a', tunic: '#7c3aed',
        skin: '#f5c79e', skinSh: '#cf9567', boots: '#281054', accent: '#fde047', weapon: 'thunderStaff', hat: true
      }
    };

    for (const [id, s] of Object.entries(specs)) {
      for (let lv = 1; lv <= 4; lv++) {
        for (let frame = 0; frame < 2; frame++) {
          const c = this.createPixelCanvas(48, 48, (ctx) => {
            const bob = frame === 1 ? -1 : 0;

            // Lv.3 & Lv.4 Arcane Ground Rune
            if (lv >= 3) {
              this.disc(ctx, 24, 42, 14, 4, lv === 4 ? 'rgba(255,216,102,0.52)' : 'rgba(147,197,253,0.38)');
            }

            // Lv.4 Radiant Wing Mantle
            if (lv === 4) {
              this.poly(ctx, [[12, 24 + bob], [4, 15 + bob], [7, 30 + bob]], s.accent);
              this.poly(ctx, [[36, 24 + bob], [44, 15 + bob], [41, 30 + bob]], s.accent);
            }

            // Back Quiver for Archers / Rangers
            if (s.weapon === 'bow' || s.weapon === 'windBow') {
              this.px(ctx, 13, 18 + bob, 4, 12, '#6b4223');
              this.px(ctx, 12, 15 + bob, 2, 3, '#f8fafc');
              this.px(ctx, 15, 16 + bob, 2, 3, s.accent);
            }

            // Flowing Cloak (grows wider & gilded on Lv.2+)
            const capeW = lv >= 2 ? 12 : 9;
            this.poly(ctx, [[18, 22 + bob], [18 - capeW, 38 + bob], [22, 39 + bob]], s.cloak);
            if (lv >= 2) {
              this.px(ctx, 18 - capeW + 1, 36 + bob, 6, 2, '#ffd866');
            }

            // Legs & Boots
            const stride = frame === 1 ? 2 : 0;
            this.px(ctx, 17 - stride, 35, 5, 7, s.boots);
            this.px(ctx, 26 + stride, 35, 5, 7, s.boots);
            this.px(ctx, 16 - stride, 40, 7, 3, '#261810');
            this.px(ctx, 25 + stride, 40, 7, 3, '#261810');

            // Torso / Robes / Armor
            this.disc(ctx, 24, 29 + bob, 8, 7, s.cloak);
            this.disc(ctx, 24, 28 + bob, 6, 6, s.tunic);
            // Chest Crest / Sash (upgraded gold breastplate on Lv.3+)
            if (lv >= 3) {
              this.px(ctx, 19, 23 + bob, 10, 8, '#ffd866');
              this.px(ctx, 21, 24 + bob, 6, 6, s.tunic);
              this.px(ctx, 23, 25 + bob, 2, 3, '#ffffff');
            } else {
              this.px(ctx, 22, 23 + bob, 4, 8, s.accent);
            }
            // Leather/Steel Belt
            this.px(ctx, 17, 32 + bob, 14, 3, '#382214');
            this.px(ctx, 22, 32 + bob, 4, 3, '#ffd866');

            // Shoulder Pauldrons (Lv.2+ armored pauldrons)
            const pSize = lv >= 3 ? 4 : (lv >= 2 ? 3 : 2);
            const pCol = lv >= 3 ? '#ffd866' : (lv === 2 ? '#cbd5e1' : s.hoodHi);
            this.disc(ctx, 15, 24 + bob, pSize, 3, pCol);
            this.disc(ctx, 33, 24 + bob, pSize, 3, pCol);

            // Head & Class Headgear
            if (s.helmet) {
              this.disc(ctx, 24, 15 + bob, 8, 7, s.hood);
              this.disc(ctx, 23, 12 + bob, 6, 4, s.hoodHi);
              this.px(ctx, 18, 15 + bob, 12, 4, '#161824');
              this.px(ctx, 20, 16 + bob, 3, 2, '#ffd866');
              this.px(ctx, 26, 16 + bob, 3, 2, '#ffd866');
              // Knight Plume (grows into twin horns/grand crest on Lv.3+)
              this.poly(ctx, [[21, 8 + bob], [24, 2 + bob], [27, 8 + bob]], '#e11d48');
              if (lv >= 3) {
                this.px(ctx, 15, 7 + bob, 3, 6, '#ffd866');
                this.px(ctx, 30, 7 + bob, 3, 6, '#ffd866');
              }
            } else {
              this.disc(ctx, 24, 16 + bob, 6, 6, s.skin);
              this.px(ctx, 19, 20 + bob, 10, 2, s.skinSh);

              if (s.hat) {
                // Curved Wizard Brim & Crown
                this.px(ctx, 13, 12 + bob, 22, 3, s.hood);
                this.poly(ctx, [[16, 12 + bob], [23, 2 + bob], [31, 12 + bob]], s.hoodHi);
                this.px(ctx, 17, 10 + bob, 14, 2, s.accent);
              } else {
                // Ranger Hood + Wind Feather
                this.disc(ctx, 24, 12 + bob, 7, 4, s.hood);
                this.px(ctx, 17, 12 + bob, 3, 8, s.hood);
                this.px(ctx, 28, 12 + bob, 3, 8, s.hood);
                this.px(ctx, 20, 9 + bob, 8, 3, s.hoodHi);
                if (id === 'windRanger') {
                  this.poly(ctx, [[29, 10 + bob], [36, 4 + bob], [33, 11 + bob]], '#d6ffea');
                }
              }

              // Eyes
              this.px(ctx, 20, 15 + bob, 2, 3, '#140f21');
              this.px(ctx, 26, 15 + bob, 2, 3, '#140f21');
              this.px(ctx, 20, 15 + bob, 1, 1, '#ffffff');
              this.px(ctx, 26, 15 + bob, 1, 1, '#ffffff');
            }

            // Tier Evolution Crest (Lv.2+ Silver/Gold/Arcane Crown)
            if (lv >= 2) {
              const cr = lv === 2 ? '#e2e8f0' : lv === 3 ? '#ffd866' : '#f472b6';
              this.px(ctx, 20, 4 + bob, 8, 2, cr);
              if (lv >= 3) {
                this.px(ctx, 19, 2 + bob, 2, 3, cr);
                this.px(ctx, 23, 1 + bob, 2, 4, '#ffffff');
                this.px(ctx, 27, 2 + bob, 2, 3, cr);
              }
            }

            // Detailed Class Weapons
            const wx = frame === 1 ? 37 : 35;
            if (s.weapon === 'bow' || s.weapon === 'windBow') {
              const bCol = s.weapon === 'windBow' ? '#62f2a2' : '#c98842';
              this.px(ctx, wx, 15 + bob, 2, 18, bCol);
              this.px(ctx, wx - 3, 14 + bob, 3, 3, bCol);
              this.px(ctx, wx - 3, 31 + bob, 3, 3, bCol);
              this.px(ctx, wx - 3, 16 + bob, 1, 16, '#f1f5f9');
              if (frame === 1) {
                this.px(ctx, wx - 3, 23 + bob, 9, 2, '#ffffff');
                this.px(ctx, wx + 5, 22 + bob, 3, 4, s.accent);
              }
            } else if (s.weapon === 'cannon') {
              this.px(ctx, 29, 22 + bob, 14, 9, '#33394a');
              this.px(ctx, 30, 23 + bob, 12, 3, '#cbd5e1');
              this.px(ctx, 35, 22 + bob, 3, 9, '#ffd866');
              this.px(ctx, 41, 21 + bob, 4, 11, '#4e5670');
              if (frame === 1) {
                this.disc(ctx, 45, 26 + bob, 3, 4, '#ff9f1c');
                this.px(ctx, 44, 25 + bob, 2, 3, '#ffffff');
              }
            } else {
              // Ornate Elemental Staff
              this.px(ctx, wx, 14 + bob, 2, 26, '#704424');
              this.px(ctx, wx - 1, 15 + bob, 4, 2, '#ffd866');
              this.disc(ctx, wx + 1, 11 + bob, 4, 4, s.hoodHi);
              this.disc(ctx, wx + 1, 11 + bob, 2, 2, s.accent);
              if (frame === 1) {
                this.px(ctx, wx - 4, 8 + bob, 2, 2, '#ffffff');
                this.px(ctx, wx + 4, 8 + bob, 2, 2, '#ffffff');
              }
            }
          });
          this.applyOutline(c, '#100a1a');
          this.cache.set(`troop_${id}_lv${lv}_f${frame}`, c);
        }
      }
    }
  }

  // ==================== 48x48 & 64x64 ENEMY SPRITES ====================
  buildEnemySprites() {
    const humanoids = {
      goblin: { skin: '#67a844', skinSh: '#416e28', armor: '#6e4726', armorHi: '#a36b3c', eye: '#ff3b3b', ear: true },
      goblinArcher: { skin: '#548c3a', skinSh: '#345922', armor: '#2e5732', armorHi: '#4e8c54', eye: '#ffd866', ear: true, bow: true },
      orc: { skin: '#447535', skinSh: '#294720', armor: '#687287', armorHi: '#a8b3cc', eye: '#ff6b35', tusks: true, bulky: true },
      skeletonWarrior: { skin: '#e8e2d5', skinSh: '#a8a194', armor: '#5e5a54', armorHi: '#918c83', eye: '#4cc9f0', skull: true },
      iceGoblin: { skin: '#74cbe8', skinSh: '#3986ab', armor: '#275382', armorHi: '#5293d6', eye: '#ffffff', ear: true },
      fireOrc: { skin: '#c43e23', skinSh: '#7a2011', armor: '#42201b', armorHi: '#ff7b3b', eye: '#fde047', tusks: true, bulky: true }
    };

    for (const [id, e] of Object.entries(humanoids)) {
      for (let frame = 0; frame < 2; frame++) {
        const c = this.createPixelCanvas(48, 48, (ctx) => {
          const bob = frame === 1 ? -2 : 0;
          const stride = frame === 1 ? 2 : 0;
          const wScale = e.bulky ? 2 : 0;

          // Legs
          this.px(ctx, 17 - stride, 35, 5, 8, e.armor);
          this.px(ctx, 26 + stride, 35, 5, 8, e.armor);
          // Torso
          this.disc(ctx, 24, 29 + bob, 8 + wScale, 7, e.armor);
          this.disc(ctx, 24, 28 + bob, 6 + wScale, 5, e.armorHi);
          if (e.bulky) {
            this.disc(ctx, 14, 24 + bob, 4, 3, '#a8b3cc');
            this.disc(ctx, 34, 24 + bob, 4, 3, '#a8b3cc');
          }
          // Arms
          this.px(ctx, 11 - wScale, 25 + bob, 4, 9, e.skin);
          this.px(ctx, 33 + wScale, 25 + bob, 4, 9, e.skin);
          // Head
          this.disc(ctx, 24, 15 + bob, 7, 6, e.skin);
          this.px(ctx, 18, 19 + bob, 12, 3, e.skinSh);

          if (e.ear) {
            this.poly(ctx, [[17, 13 + bob], [10, 10 + bob], [16, 17 + bob]], e.skin);
            this.poly(ctx, [[31, 13 + bob], [38, 10 + bob], [32, 17 + bob]], e.skin);
          }
          if (e.tusks) {
            this.px(ctx, 18, 18 + bob, 3, 4, '#fff8e7');
            this.px(ctx, 27, 18 + bob, 3, 4, '#fff8e7');
          }
          if (e.skull) {
            // Visible ribs & shield
            for (let ry = 25; ry <= 31; ry += 3) this.px(ctx, 20, ry + bob, 8, 2, e.skin);
            this.disc(ctx, 12, 29 + bob, 5, 7, '#64748b');
            this.disc(ctx, 12, 29 + bob, 3, 4, '#94a3b8');
          }
          // Eyes
          this.px(ctx, 19, 14 + bob, 3, 3, e.eye);
          this.px(ctx, 26, 14 + bob, 3, 3, e.eye);
          // Weapon
          if (e.bow) {
            this.px(ctx, 37, 18 + bob, 2, 14, '#8c5a2b');
          } else {
            this.px(ctx, 37 + wScale, 15 + bob, 3, 15, '#cbd5e1');
            this.px(ctx, 38 + wScale, 15 + bob, 2, 4, '#ffffff');
            this.px(ctx, 35 + wScale, 28 + bob, 6, 3, '#5c3c22');
          }
        });
        this.applyOutline(c, '#100a1a');
        this.cache.set(`enemy_${id}_f${frame}`, c);
      }
    }

    // 48x48 Elementals & Winged Harpies
    const elementals = {
      waterElemental: { main: '#3b82f6', hi: '#bae6fd', dark: '#1d4ed8', eye: '#ffffff' },
      fireElemental: { main: '#ff6b35', hi: '#fde047', dark: '#b91c1c', eye: '#ffffff', flame: true },
      windHarpy: { main: '#2ec474', hi: '#d6ffea', dark: '#15633c', eye: '#fde047', winged: true },
      electricElemental: { main: '#a855f7', hi: '#fef08a', dark: '#581c87', eye: '#ffffff' },
      corruptedElemental: { main: '#9333ea', hi: '#f472b6', dark: '#3b0764', eye: '#ff2e93' }
    };

    for (const [id, el] of Object.entries(elementals)) {
      for (let frame = 0; frame < 2; frame++) {
        const c = this.createPixelCanvas(48, 48, (ctx) => {
          const floatY = frame === 1 ? -3 : 0;
          if (el.winged) {
            const wy = frame === 1 ? 14 : 20;
            this.poly(ctx, [[17, 22 + floatY], [3, wy], [6, wy + 9], [16, 28 + floatY]], el.hi);
            this.poly(ctx, [[31, 22 + floatY], [45, wy], [42, wy + 9], [32, 28 + floatY]], el.hi);
          }
          if (el.flame) {
            this.poly(ctx, [[16, 18 + floatY], [24, 4 + floatY], [32, 18 + floatY]], el.hi);
          }
          this.disc(ctx, 24, 21 + floatY, 11, 11, el.main);
          this.disc(ctx, 24, 15 + floatY, 8, 6, el.hi);
          this.disc(ctx, 24, 31 + floatY, 7, 6, el.dark);
          this.poly(ctx, [[19, 34 + floatY], [24, 44 + floatY], [29, 34 + floatY]], el.hi);
          this.px(ctx, frame === 0 ? 10 : 12, 12 + floatY, 3, 3, el.hi);
          this.px(ctx, frame === 0 ? 35 : 33, 25 + floatY, 3, 3, el.hi);
          this.px(ctx, 19, 19 + floatY, 4, 3, el.eye);
          this.px(ctx, 25, 19 + floatY, 4, 3, el.eye);
        });
        this.applyOutline(c, '#100a1a');
        this.cache.set(`enemy_${id}_f${frame}`, c);
      }
    }

    // 48x48 Frost Wolf
    for (let frame = 0; frame < 2; frame++) {
      const c = this.createPixelCanvas(48, 48, (ctx) => {
        const stride = frame === 1 ? 3 : 0;
        this.disc(ctx, 22, 26, 13, 7, '#6fc2e8');
        this.disc(ctx, 20, 22, 10, 5, '#bceeff');
        this.disc(ctx, 34, 18, 7, 6, '#8ad8f5');
        this.px(ctx, 38, 17, 6, 4, '#bceeff'); // snout
        this.poly(ctx, [[29, 14], [31, 7], [34, 14]], '#e0f7ff');
        this.poly(ctx, [[35, 14], [37, 7], [40, 14]], '#e0f7ff');
        this.px(ctx, 37, 16, 3, 2, '#ff4778');
        this.poly(ctx, [[10, 23], [3, 18 - stride], [9, 27]], '#d9f5ff');
        this.px(ctx, 12 - stride, 32, 4, 9, '#39779e');
        this.px(ctx, 28 + stride, 32, 4, 9, '#39779e');
      });
      this.applyOutline(c, '#100a1a');
      this.cache.set(`enemy_frostWolf_f${frame}`, c);
    }

    // 64x64 Large Enemies (Golems, Heavy Knights, Beasts)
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
        const c = this.createPixelCanvas(64, 64, (ctx) => {
          const bob = frame === 1 ? -2 : 0;
          const stride = frame === 1 ? 3 : 0;
          if (lu.shape === 'golem') {
            this.disc(ctx, 32, 29 + bob, 17, 15, lu.main);
            this.disc(ctx, 32, 19 + bob, 12, 8, lu.hi);
            this.disc(ctx, 12, 31 + bob, 6, 11, lu.dark);
            this.disc(ctx, 52, 31 + bob, 6, 11, lu.dark);
            this.px(ctx, 18 - stride, 44, 9, 13, lu.dark);
            this.px(ctx, 37 + stride, 44, 9, 13, lu.dark);
            this.px(ctx, 24, 19 + bob, 5, 3, lu.eye);
            this.px(ctx, 35, 19 + bob, 5, 3, lu.eye);
            this.disc(ctx, 32, 33 + bob, 6, 6, lu.hi);
            this.px(ctx, 30, 31 + bob, 4, 4, '#ffffff');
          } else if (lu.shape === 'knight') {
            this.disc(ctx, 32, 17 + bob, 10, 8, lu.main);
            this.px(ctx, 24, 8 + bob, 16, 4, lu.hi);
            this.disc(ctx, 32, 35 + bob, 14, 11, lu.dark);
            this.disc(ctx, 32, 34 + bob, 10, 8, lu.main);
            this.disc(ctx, 15, 28 + bob, 6, 5, lu.hi);
            this.disc(ctx, 49, 28 + bob, 6, 5, lu.hi);
            this.px(ctx, 26, 16 + bob, 4, 3, lu.eye);
            this.px(ctx, 34, 16 + bob, 4, 3, lu.eye);
            this.px(ctx, 21 - stride, 46, 7, 12, lu.dark);
            this.px(ctx, 36 + stride, 46, 7, 12, lu.dark);
            this.px(ctx, 52, 12 + bob, 4, 30, lu.hi);
            this.px(ctx, 49, 34 + bob, 10, 3, '#ffd866');
          } else {
            this.disc(ctx, 28, 34 + bob, 17, 11, lu.main);
            this.disc(ctx, 26, 28 + bob, 13, 6, lu.hi);
            this.disc(ctx, 45, 22 + bob, 9, 8, lu.main);
            this.poly(ctx, [[38, 16 + bob], [40, 6 + bob], [44, 15 + bob]], lu.hi);
            this.poly(ctx, [[47, 16 + bob], [51, 6 + bob], [52, 16 + bob]], lu.hi);
            this.px(ctx, 47, 21 + bob, 4, 3, lu.eye);
            this.px(ctx, 15 - stride, 43, 6, 13, lu.dark);
            this.px(ctx, 35 + stride, 43, 6, 13, lu.dark);
          }
        });
        this.applyOutline(c, '#100a1a');
        this.cache.set(`enemy_${id}_f${frame}`, c);
      }
    }
  }

  // ==================== 96x96 CHAPTER BOSSES & 112x112 MALEKITH ====================
  buildBossSprites() {
    const chapterBosses = {
      bossWarlord: { main: '#57606f', hi: '#b2bec3', accent: '#ff6b35', skin: '#4e7a3d', eye: '#ff3b3b' },
      bossFrostMonarch: { main: '#1e4d8c', hi: '#7ee8fa', accent: '#ffffff', skin: '#7cc6eb', eye: '#ffffff' },
      bossMagmaColossus: { main: '#7a1c12', hi: '#ff7b3b', accent: '#fde047', skin: '#3b100c', eye: '#fde047' },
      bossTempestArchon: { main: '#4c1d95', hi: '#c084fc', accent: '#67e8f9', skin: '#7e6bc4', eye: '#fde047' }
    };

    for (const [id, b] of Object.entries(chapterBosses)) {
      const c = this.createPixelCanvas(96, 96, (ctx) => {
        this.poly(ctx, [[26, 22], [22, 6], [34, 18]], b.accent);
        this.poly(ctx, [[70, 22], [74, 6], [62, 18]], b.accent);
        this.px(ctx, 34, 12, 28, 8, b.hi);
        this.disc(ctx, 48, 30, 15, 12, b.skin);
        this.px(ctx, 39, 28, 6, 4, b.eye);
        this.px(ctx, 51, 28, 6, 4, b.eye);
        this.disc(ctx, 48, 56, 24, 18, b.main);
        this.disc(ctx, 48, 54, 18, 13, b.hi);
        this.disc(ctx, 48, 52, 8, 8, b.accent);
        this.disc(ctx, 18, 46, 9, 9, b.hi);
        this.disc(ctx, 78, 46, 9, 9, b.hi);
        this.px(ctx, 29, 73, 13, 16, b.main);
        this.px(ctx, 54, 73, 13, 16, b.main);
      });
      this.applyOutline(c, '#0b0612');
      this.cache.set(`boss_${id}`, c);
    }

    // 112x112 FINAL BOSS: MALEKITH, THE VOID SOVEREIGN
    const malekith = this.createPixelCanvas(112, 112, (ctx) => {
      // Sweeping Void Cloak
      this.poly(ctx, [[22, 42], [10, 98], [102, 98], [90, 42]], '#1a0836');
      this.disc(ctx, 56, 66, 32, 26, '#2d1259');
      // Tall Crown Horns
      this.poly(ctx, [[32, 26], [24, 4], [42, 22]], '#a855f7');
      this.poly(ctx, [[80, 26], [88, 4], [70, 22]], '#a855f7');
      this.px(ctx, 38, 18, 36, 8, '#f472b6');
      this.disc(ctx, 56, 15, 6, 6, '#fde047');
      // Hood & Eyes
      this.disc(ctx, 56, 38, 17, 14, '#130524');
      this.px(ctx, 45, 36, 7, 5, '#ff2e93');
      this.px(ctx, 60, 36, 7, 5, '#ff2e93');
      // Spiked Void Pauldrons
      this.disc(ctx, 22, 47, 11, 9, '#581c87');
      this.disc(ctx, 90, 47, 11, 9, '#581c87');
      this.px(ctx, 14, 34, 14, 7, '#c084fc');
      this.px(ctx, 84, 34, 14, 7, '#c084fc');
      // Void Essence Core Chestplate
      this.disc(ctx, 56, 68, 18, 15, '#3b0764');
      this.disc(ctx, 56, 68, 11, 10, '#a855f7');
      this.disc(ctx, 56, 68, 6, 5, '#ff2e93');
      this.px(ctx, 54, 66, 4, 4, '#ffffff');
      // Void Staff
      this.px(ctx, 94, 24, 5, 76, '#4c1d95');
      this.disc(ctx, 96, 20, 9, 9, '#c084fc');
      this.disc(ctx, 96, 20, 4, 4, '#ff2e93');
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
        this.px(ctx, 2, 2, 60, 60, 'rgba(255,255,255,0.04)');
        this.disc(ctx, 32, 56, 22, 14, p.armor);
        this.px(ctx, 16, 44, 32, 6, p.trim);
        this.disc(ctx, 32, 22, 16, 13, p.hair);
        this.disc(ctx, 32, 14, 12, 5, p.hairHi);
        if (p.horns) {
          this.px(ctx, 12, 4, 6, 14, '#a855f7');
          this.px(ctx, 46, 4, 6, 14, '#a855f7');
        }
        this.disc(ctx, 32, 29, 12, 12, p.skin);
        this.px(ctx, 23, 26, 6, 4, '#ffffff');
        this.px(ctx, 35, 26, 6, 4, '#ffffff');
        this.px(ctx, 25, 26, 4, 4, p.eye);
        this.px(ctx, 37, 26, 4, 4, p.eye);
        this.px(ctx, 23, 24, 6, 2, p.hair);
        this.px(ctx, 35, 24, 6, 2, p.hair);
        if (p.beard) {
          this.disc(ctx, 32, 39, 10, 7, p.hairHi);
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
