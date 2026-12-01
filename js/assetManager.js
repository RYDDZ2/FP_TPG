/**
 * assetManager.js
 * 16-bit Pixel Art Sprite Generator & Asset Cache.
 * Supports external PNG loading from /assets/sprites/ with rich procedural
 * pixel-matrix fallbacks so every sprite, portrait, tile, and orb is crisp pixel art.
 */
window.EF = window.EF || {};

window.EF.AssetManager = class AssetManager {
  constructor() {
    this.cache = new Map();
    this.externalImages = new Map();
    this.initSprites();
  }

  /**
   * Optional async preload for external PNG overrides in /assets/sprites/
   */
  tryLoadExternal(key, path) {
    const img = new Image();
    img.onload = () => {
      this.externalImages.set(key, img);
    };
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
    this.buildTroopSprites();
    this.buildEnemySprites();
    this.buildBossSprites();
    this.buildOrbSprites();
    this.buildPortraitSprites();
    this.buildBiomeTiles();
  }

  buildTroopSprites() {
    // 16x16 pixel matrices for all 6 troops + tier crown/aura variations
    const troopDefs = {
      archer: {
        palette: {
          o: '#16111f', h: '#3a7d44', H: '#59b366', s: '#f5c79e',
          c: '#2a5a35', b: '#8c5a2b', B: '#d49b57', g: '#ffd866', e: '#1b1426'
        },
        frames: [
          [
            '......hhhh......',
            '.....hHHHHh.....',
            '....oHHHHHho....',
            '....osssssso....',
            '....oseeseso....',
            '.....osssso.....',
            '....occcccco..b.',
            '...ohccccccoh.B.',
            '...oshccccbso.B.',
            '....ohccccbB..B.',
            '.....occcco..b..',
            '.....ob..bo.....',
            '.....ob..bo.....',
            '....oob..boo....',
            '................',
            '................'
          ],
          [
            '......hhhh......',
            '.....hHHHHh.....',
            '....oHHHHHho....',
            '....osssssso....',
            '....oseeseso....',
            '.....osssso.....',
            '....occcccco.b..',
            '...ohccccccohB..',
            '...oshccccbsBBg.',
            '....ohccccbB.B..',
            '.....occcco..b..',
            '.....ob..bo.....',
            '....ob....bo....',
            '...oob....boo...',
            '................',
            '................'
          ]
        ]
      },
      mage: {
        palette: {
          o: '#16111f', r: '#b83227', R: '#f25c3b', y: '#ffd166',
          s: '#f5c79e', d: '#5c1816', w: '#784826', e: '#1b1426'
        },
        frames: [
          [
            '.......rr.......',
            '......rRRr......',
            '.....rRRRRr.....',
            '....rrrrrrrr....',
            '....osssssso....',
            '....oseeseso....',
            '.....orrrro.....',
            '...oorRRRRroo.y.',
            '..orRRRRRRRro.w.',
            '..osRRRRRRRso.w.',
            '...odRRRRRdo..w.',
            '....odddddo...w.',
            '....oddddo....w.',
            '...ooddddoo.....',
            '................',
            '................'
          ],
          [
            '.......rr.......',
            '......rRRr......',
            '.....rRRRRr.....',
            '....rrrrrrrr....',
            '....osssssso....',
            '....oseeseso....',
            '.....orrrro..y..',
            '...oorRRRRro.yR.',
            '..orRRRRRRRrow..',
            '..osRRRRRRRso.w.',
            '...odRRRRRdo..w.',
            '....odddddo...w.',
            '....oddddo....w.',
            '...ooddddoo.....',
            '................',
            '................'
          ]
        ]
      },
      iceMage: {
        palette: {
          o: '#16111f', b: '#2b7de9', B: '#72d6ff', c: '#d8f7ff',
          s: '#f4d9c6', d: '#193d7a', e: '#1b1426'
        },
        frames: [
          [
            '.......cc.......',
            '......bBBb......',
            '.....bBBBBb.....',
            '....bbbbbbbb....',
            '....osssssso....',
            '....oseeseso....',
            '.....obbbbo...c.',
            '...oobBBBBboo.B.',
            '..obBBBBBBBbo.b.',
            '..osBBBBBBBso.d.',
            '...odBBBBbdo..d.',
            '....odddddo...d.',
            '....oddddo......',
            '...ooddddoo.....',
            '................',
            '................'
          ],
          [
            '.......cc.......',
            '......bBBb......',
            '.....bBBBBb.....',
            '....bbbbbbbb....',
            '....osssssso....',
            '....oseeseso....',
            '.....obbbbo..cB.',
            '...oobBBBBbo.cc.',
            '..obBBBBBBBbo.b.',
            '..osBBBBBBBso.d.',
            '...odBBBBbdo..d.',
            '....odddddo...d.',
            '....oddddo......',
            '...ooddddoo.....',
            '................',
            '................'
          ]
        ]
      },
      cannonKnight: {
        palette: {
          o: '#16111f', m: '#6e768f', M: '#aeb8d4', d: '#3c4154',
          g: '#e6b84c', r: '#b53844', k: '#222430'
        },
        frames: [
          [
            '.....oooooo.....',
            '....omMMMMmo....',
            '...omMMmmMMmo...',
            '...omMkkkkMmo...',
            '...omMggggMmo...',
            '....oddddddo....',
            '..ooomMMMMmooo..',
            '.orrmMMMMMMmkkk.',
            '.orrmMMMMMMmkMk.',
            '..oodMMMMMMdkkk.',
            '....oddddddo....',
            '....ommoommo....',
            '....oddo.oddo...',
            '...ooddo.oddoo..',
            '................',
            '................'
          ],
          [
            '.....oooooo.....',
            '....omMMMMmo....',
            '...omMMmmMMmo...',
            '...omMkkkkMmo...',
            '...omMggggMmo...',
            '....oddddddo....',
            '..ooomMMMMmooo..',
            '.orrmMMMMMMmkkkr',
            '.orrmMMMMMMmkMky',
            '..oodMMMMMMdkkk.',
            '....oddddddo....',
            '....ommoommo....',
            '....oddo.oddo...',
            '...ooddo.oddoo..',
            '................',
            '................'
          ]
        ]
      },
      windRanger: {
        palette: {
          o: '#16111f', g: '#28a76b', G: '#6ef3a5', l: '#d3ffe6',
          s: '#f5c79e', d: '#16593a', e: '#1b1426'
        },
        frames: [
          [
            '.....gGGGGg.....',
            '....gGGGGGGg....',
            '...lGooooooGl...',
            '....osssssso....',
            '....oseeseso....',
            '.....oggggo.....',
            '...oogGGGGgoo.l.',
            '..ogGGGGGGGGolG.',
            '..osGGGGGGGGsg..',
            '...odGGGGGGdo...',
            '...lodddddo.....',
            '....odg..gdo....',
            '....odg..gdo....',
            '...oodo..odoo...',
            '................',
            '................'
          ],
          [
            '.....gGGGGg.....',
            '....gGGGGGGg....',
            '...lGooooooGl...',
            '....osssssso....',
            '....oseeseso....',
            '.....oggggo..ll.',
            '...oogGGGGgo.lG.',
            '..ogGGGGGGGGog..',
            '..osGGGGGGGGsg..',
            '...odGGGGGGdo...',
            '....odddddo.....',
            '....odg..gdo....',
            '...odg....gdo...',
            '..oodo....odoo..',
            '................',
            '................'
          ]
        ]
      },
      thunderMage: {
        palette: {
          o: '#16111f', p: '#7b3fe4', P: '#c084fc', y: '#fde047',
          s: '#f5c79e', d: '#3b1875', e: '#1b1426'
        },
        frames: [
          [
            '......yPPy......',
            '.....pPPPPp.....',
            '....pPPPPPPp....',
            '....pppppppp....',
            '....osssssso....',
            '....oseeseso....',
            '.....oppppo...y.',
            '...oopPPPPpoo.y.',
            '..opPPPPPPPPo.p.',
            '..osPPPPPPPPo.d.',
            '...odPPPPpdo..d.',
            '....odddddo...d.',
            '....oddddo......',
            '...ooddddoo.....',
            '................',
            '................'
          ],
          [
            '......yPPy......',
            '.....pPPPPp.....',
            '....pPPPPPPp....',
            '....pppppppp....',
            '....osssssso....',
            '....oseeseso....',
            '.....oppppo..yy.',
            '...oopPPPPpo.yP.',
            '..opPPPPPPPPo.p.',
            '..osPPPPPPPPo.d.',
            '...odPPPPpdo..d.',
            '....odddddo...d.',
            '....oddddo......',
            '...ooddddoo.....',
            '................',
            '................'
          ]
        ]
      }
    };

    for (const [id, def] of Object.entries(troopDefs)) {
      for (let lv = 1; lv <= 4; lv++) {
        def.frames.forEach((mat, fIdx) => {
          const key = `troop_${id}_lv${lv}_f${fIdx}`;
          const canvas = this.createPixelCanvas(16, 16, (ctx) => {
            this.drawMatrix(ctx, mat, def.palette, 1, 0, 0);
            // Tier visual indicator: crown/aura pixels for merged levels
            if (lv >= 2) {
              ctx.fillStyle = lv === 2 ? '#c0c7d9' : lv === 3 ? '#ffd866' : '#f472b6';
              ctx.fillRect(6, 0, 4, 1);
              if (lv >= 3) {
                ctx.fillRect(5, 0, 1, 2);
                ctx.fillRect(10, 0, 1, 2);
              }
              if (lv === 4) {
                ctx.fillStyle = '#fff59d';
                ctx.fillRect(7, 0, 2, 1);
                ctx.fillStyle = 'rgba(255,216,102,0.5)';
                ctx.fillRect(1, 14, 14, 1);
              }
            }
          });
          this.cache.set(key, canvas);
        });
      }
    }
  }

  buildEnemySprites() {
    const mkEnemy = (id, pal, f0, f1) => {
      [f0, f1 || f0].forEach((mat, idx) => {
        this.cache.set(`enemy_${id}_f${idx}`, this.createPixelCanvas(16, 16, (ctx) => {
          this.drawMatrix(ctx, mat, pal, 1, 0, 0);
        }));
      });
    };

    const humanoidA = [
      '....oooooo......',
      '...oSSSSSSo.....',
      '..oSSSSSSSSo....',
      '..oSeSSSeSSo....',
      '...oSSSSSSo.....',
      '....oooooo......',
      '..ooAAAAAAoo....',
      '.oAAAAAAAAAAo...',
      '.oSAAAssAAAASo..',
      '..oAAAAAAAAo....',
      '...oAAAAAAo.....',
      '...oLL..LLo.....',
      '...oLL..LLo.....',
      '..ooBB..BBoo....',
      '................',
      '................'
    ];
    const humanoidB = [
      '....oooooo......',
      '...oSSSSSSo.....',
      '..oSSSSSSSSo....',
      '..oSeSSSeSSo....',
      '...oSSSSSSo.....',
      '....oooooo......',
      '..ooAAAAAAoo....',
      '.oAAAAAAAAAAo...',
      '.oSAAAssAAAASo..',
      '..oAAAAAAAAo....',
      '...oAAAAAAo.....',
      '..oLL....LLo....',
      '.oLL......LLo...',
      '.ooBB....BBoo...',
      '................',
      '................'
    ];

    const elementSpriteA = [
      '......oooo......',
      '....ooCCCCoo....',
      '...oCCCCCCCCo...',
      '..oCCCWWWWCCCo..',
      '..oCWCCWWCCWCo..',
      '..oCCCCCCCCCCo..',
      '...oCCCCCCCCo...',
      '..oCCDDDDDDCCo..',
      '.oCCDDDDDDDDCCo.',
      '.oCDDDDDDDDDDCo.',
      '..oCDDDDDDDDCo..',
      '...oCCCCCCCCo...',
      '....oCCooCCo....',
      '.....oo..oo.....',
      '................',
      '................'
    ];
    const elementSpriteB = [
      '.....oooooo.....',
      '....oCCCCCCo....',
      '...oCCCCCCCCo...',
      '..oCCCWWWWCCCo..',
      '..oCWCCWWCCWCo..',
      '..oCCCCCCCCCCo..',
      '...oCCCCCCCCo...',
      '..oCCDDDDDDCCo..',
      '.oCCDDDDDDDDCCo.',
      '.oCCDDDDDDDDCCo.',
      '..oCDDDDDDDDCo..',
      '...oCCCCCCCCo...',
      '....oCo..oCo....',
      '....oo....oo....',
      '................',
      '................'
    ];

    const beastA = [
      '................',
      '..oo......oo....',
      '.oBBo....oBBo...',
      '.oBBBo..oBBBo...',
      '.oBBBBBBBBBBoo..',
      '..oBBeBBBBeBBBo.',
      '..oBBBBBBBBWWBo.',
      '..oBBBBBBBBBBBo.',
      '...ooBBBBBBBBoo.',
      '...oBBBBBBBBBo..',
      '..oBBBo..oBBBo..',
      '..oBBo....oBBo..',
      '.ooBBo....oBBoo.',
      '................',
      '................',
      '................'
    ];
    const beastB = [
      '................',
      '..oo......oo....',
      '.oBBo....oBBo...',
      '.oBBBo..oBBBo...',
      '.oBBBBBBBBBBoo..',
      '..oBBeBBBBeBBBo.',
      '..oBBBBBBBBWWBo.',
      '..oBBBBBBBBBBBo.',
      '...ooBBBBBBBBoo.',
      '...oBBBBBBBBBo..',
      '...oBBo..oBBo...',
      '..oBBo....oBBo..',
      '.ooBBo....oBBoo.',
      '................',
      '................',
      '................'
    ];

    mkEnemy('goblin', { o: '#16111f', S: '#65a344', e: '#ff4d4d', A: '#6e4726', s: '#65a344', L: '#4d3119', B: '#2b1b0e' }, humanoidA, humanoidB);
    mkEnemy('goblinArcher', { o: '#16111f', S: '#558b3b', e: '#ffd866', A: '#355c32', s: '#558b3b', L: '#3b2d23', B: '#8c5a2b' }, humanoidA, humanoidB);
    mkEnemy('orc', { o: '#16111f', S: '#457536', e: '#ff6b35', A: '#697287', s: '#9aa4bd', L: '#3b4152', B: '#222530' }, humanoidA, humanoidB);
    mkEnemy('skeletonWarrior', { o: '#16111f', S: '#e5e0d5', e: '#52e3ff', A: '#8f897d', s: '#e5e0d5', L: '#cfc9bc', B: '#5c584f' }, humanoidA, humanoidB);

    mkEnemy('iceGoblin', { o: '#16111f', S: '#74c7e8', e: '#ffffff', A: '#2d5c8f', s: '#74c7e8', L: '#1e3c61', B: '#bdeeff' }, humanoidA, humanoidB);
    mkEnemy('waterElemental', { o: '#0e1d38', C: '#3b82f6', W: '#bae6fd', D: '#1d4ed8' }, elementSpriteA, elementSpriteB);
    mkEnemy('frostWolf', { o: '#13243b', B: '#8ad8f5', e: '#ff5277', W: '#e0f7ff' }, beastA, beastB);
    mkEnemy('iceGolem', { o: '#122238', C: '#67d4ff', W: '#e6fbff', D: '#2972a6' }, elementSpriteA, elementSpriteB);

    mkEnemy('fireOrc', { o: '#1f0d0a', S: '#b83c23', e: '#ffe066', A: '#47221c', s: '#ff7b3b', L: '#2e1612', B: '#ff9e3b' }, humanoidA, humanoidB);
    mkEnemy('fireElemental', { o: '#260b07', C: '#ff6b35', W: '#fde047', D: '#b91c1c' }, elementSpriteA, elementSpriteB);
    mkEnemy('flameKnight', { o: '#1c0b0c', S: '#45282c', e: '#ff9f1c', A: '#8a2525', s: '#ff593b', L: '#471515', B: '#ffd166' }, humanoidA, humanoidB);
    mkEnemy('lavaBeast', { o: '#210a08', B: '#c93822', e: '#fde047', W: '#ff9f1c' }, beastA, beastB);

    mkEnemy('windHarpy', { o: '#0d261d', C: '#52d681', W: '#e6fff2', D: '#1f7a53' }, elementSpriteA, elementSpriteB);
    mkEnemy('thunderKnight', { o: '#140c24', S: '#6a48a8', e: '#fde047', A: '#473178', s: '#c084fc', L: '#2c1d4d', B: '#fde047' }, humanoidA, humanoidB);
    mkEnemy('electricElemental', { o: '#170a2b', C: '#c084fc', W: '#fef08a', D: '#7e22ce' }, elementSpriteA, elementSpriteB);

    mkEnemy('voidKnight', { o: '#0a0512', S: '#2c1b47', e: '#ff47b6', A: '#3c255e', s: '#a855f7', L: '#1c102e', B: '#7e22ce' }, humanoidA, humanoidB);
    mkEnemy('corruptedElemental', { o: '#0c0514', C: '#9333ea', W: '#f472b6', D: '#3b0764' }, elementSpriteA, elementSpriteB);
    mkEnemy('voidBeast', { o: '#0a0412', B: '#4c1d95', e: '#ff47b6', W: '#c084fc' }, beastA, beastB);
  }

  buildBossSprites() {
    const mkBoss = (id, colors) => {
      const mat = [
        '......oooooooooo......',
        '....ooPPPPPPPPPPoo....',
        '...oPPCCCCCCCCCCPPo...',
        '..oPPCooooooooooCPPo..',
        '..oPCoSSSSSSSSSSoCPo..',
        '..oPCoSeeSSSSeeSoCPo..',
        '..oPCoSSSSSSSSSSoCPo..',
        '...oCCoSSMMMMSSoCCo...',
        '.oooCCooooooooooCCooo.',
        'oPCCCCCCCCCCCCCCCCCCPo',
        'oPCSSSSSSSSSSSSSSSSCPo',
        'oPCSCCCCCCCCCCCCCCCSPo',
        '.ooCCCCCCCCCCCCCCCCoo.',
        '..oCCCCddddddddCCCCo..',
        '..oCCCddddddddddCCCo..',
        '..oCCddddddddddddCCo..',
        '...oodddddoooodddoo...',
        '...ooddddo....odddo...',
        '..ooodddo......odddooo',
        '..oooooo........oooooo'
      ];
      this.cache.set(`boss_${id}`, this.createPixelCanvas(24, 24, (ctx) => {
        this.drawMatrix(ctx, mat, colors, 1, 1, 2);
      }));
    };

    mkBoss('bossWarlord', { o: '#120d14', P: '#9ca3af', C: '#4b5563', S: '#4e7a3d', e: '#ff3b3b', M: '#e5e7eb', d: '#374151' });
    mkBoss('bossFrostMonarch', { o: '#0c192c', P: '#bae6fd', C: '#38bdf8', S: '#93c5fd', e: '#ffffff', M: '#e0f2fe', d: '#1e3a8a' });
    mkBoss('bossMagmaColossus', { o: '#1f0806', P: '#fde047', C: '#ea580c', S: '#7c2d12', e: '#fde047', M: '#fb923c', d: '#450a0a' });
    mkBoss('bossTempestArchon', { o: '#130924', P: '#fde047', C: '#a855f7', S: '#67e8f9', e: '#fef08a', M: '#e9d5ff', d: '#4c1d95' });

    // Malekith — The Void Sovereign (extra crown horns & Void staff)
    const malekithMat = [
      '...oo............oo...',
      '..oVVo..........oVVo..',
      '..oVVVo..oooo..oVVVo..',
      '...oVVVoPPPPPPoVVVo...',
      '...oPPCCCCCCCCCCPPo...',
      '..oPCoSSSSSSSSSSoCPo..',
      '..oPCoSeeSSSSeeSoCPo..',
      '..oPCoSSSSSSSSSSoCPo..',
      '...oCCoSSMMMMSSoCCo...',
      '.oooCCooooooooooCCooo.',
      'oPCCCCCCCCCCCCCCCCCCPo',
      'oPCSSVVVVVVVVVVVVSSCPo',
      'oPCSVVVPPPPPPPPVVVSCPo',
      '.ooCCVVVVVVVVVVVVCCoo.',
      '..oCCddddddddddddCCo..',
      '..oCCddddVVVVddddCCo..',
      '...ooddddooooodddoo...',
      '...oodddo......odddo..',
      '..ooodddo......odddooo',
      '..oooooo........oooooo'
    ];
    this.cache.set('boss_malekith', this.createPixelCanvas(24, 24, (ctx) => {
      this.drawMatrix(ctx, malekithMat, {
        o: '#07030d', V: '#a855f7', P: '#f472b6', C: '#2e1065',
        S: '#4c1d95', e: '#ff2e93', M: '#e9d5ff', d: '#17072e'
      }, 1, 1, 2);
    }));
  }

  buildOrbSprites() {
    const elements = window.EF.CONFIG.ELEMENTS;
    for (const [id, el] of Object.entries(elements)) {
      this.cache.set(`orb_${id}`, this.createPixelCanvas(12, 12, (ctx) => {
        // Pixel sphere with highlight and rim
        const m = [
          '...oooooo...',
          '..oGGGGGGoo.',
          '.oGGCCCCGGoo',
          '.oGCCCCCCGG.',
          'oGCCWWWCCGG.',
          'oGCCWWCCCGG.',
          'oGCCCCCCCGG.',
          '.oGCCCCCCGo.',
          '.oGGGGGGGGo.',
          '..oooooooo..'
        ];
        this.drawMatrix(ctx, m, {
          o: '#120d1d',
          C: el.color,
          G: el.glow,
          W: '#ffffff'
        }, 1, 0, 1);
      }));
    }
  }

  buildPortraitSprites() {
    const mkPortrait = (id, pal) => {
      const m = [
        '................',
        '....hhhhhhhh....',
        '...hHHHHHHHHh...',
        '..hHHHHHHHHHHh..',
        '..hHHooooooHHh..',
        '..hHoSSSSSSoHh..',
        '..hHoSeeSeeoHh..',
        '..hHoSSSSSSoHh..',
        '...ooSSmmSSoo...',
        '....oSSSSSSo....',
        '..oooAAAAAAooo..',
        '.oAAAAggggAAAAo.',
        '.oAAAAAAAAAAAAo.',
        '.oAAAddddddAAAo.',
        '.oAAAddddddAAAo.',
        '................'
      ];
      this.cache.set(`portrait_${id}`, this.createPixelCanvas(48, 48, (ctx) => {
        ctx.fillStyle = pal.bg || '#1e1533';
        ctx.fillRect(0, 0, 48, 48);
        this.drawMatrix(ctx, m, pal, 3, 0, 0);
      }));
    };

    mkPortrait('commander', {
      bg: '#1c2842', o: '#120d1a', h: '#3a5795', H: '#6188db',
      S: '#f5c79e', e: '#1b1626', m: '#d99b78', A: '#3c6e91', g: '#ffd866', d: '#253c59'
    });
    mkPortrait('lyra', {
      bg: '#1c382c', o: '#120d1a', h: '#8f4722', H: '#d4743b',
      S: '#fce0c5', e: '#235c47', m: '#e09a84', A: '#2e7a58', g: '#ffd866', d: '#1d4f38'
    });
    mkPortrait('sage', {
      bg: '#331d19', o: '#120d1a', h: '#b8b8c9', H: '#f2f2ff',
      S: '#edd0b7', e: '#ff8c2b', m: '#e8e8f5', A: '#8f2d22', g: '#ffd866', d: '#521710'
    });
    mkPortrait('warlord', {
      bg: '#2b141c', o: '#0d060a', h: '#4b5563', H: '#9ca3af',
      S: '#4e7a3d', e: '#ff3b3b', m: '#e5e7eb', A: '#374151', g: '#d97706', d: '#1f2937'
    });
    mkPortrait('malekith', {
      bg: '#1a0729', o: '#07020d', h: '#581c87', H: '#a855f7',
      S: '#4c1d95', e: '#ff2e93', m: '#c084fc', A: '#2e1065', g: '#f472b6', d: '#140529'
    });
  }

  buildBiomeTiles() {
    const biomes = {
      forest: { base: '#214229', tex1: '#2a5434', tex2: '#19331f', accent: '#48824c', path: '#8c7253', pathEdge: '#59452e' },
      snow: { base: '#9ec5db', tex1: '#b7daf0', tex2: '#81adc7', accent: '#e1f4ff', path: '#5c738f', pathEdge: '#394b61' },
      volcano: { base: '#381e1c', tex1: '#4a2825', tex2: '#261211', accent: '#d95724', path: '#54494c', pathEdge: '#2e2629' },
      storm: { base: '#242b4a', tex1: '#2f3861', tex2: '#191f38', accent: '#687ed4', path: '#6d7599', pathEdge: '#424863' },
      void: { base: '#1a1129', tex1: '#25183b', tex2: '#120b1f', accent: '#7e30ba', path: '#3f2c59', pathEdge: '#241638' }
    };

    for (const [biome, c] of Object.entries(biomes)) {
      this.cache.set(`tile_${biome}`, this.createPixelCanvas(32, 32, (ctx) => {
        ctx.fillStyle = c.base;
        ctx.fillRect(0, 0, 32, 32);
        // Subtle 16-bit checkerboard grass/stone texture
        ctx.fillStyle = c.tex1;
        ctx.fillRect(2, 3, 4, 2);
        ctx.fillRect(18, 12, 5, 2);
        ctx.fillRect(8, 24, 4, 2);
        ctx.fillStyle = c.tex2;
        ctx.fillRect(22, 4, 3, 2);
        ctx.fillRect(5, 15, 3, 3);
        ctx.fillRect(24, 25, 4, 2);
        ctx.fillStyle = c.accent;
        ctx.fillRect(12, 7, 2, 2);
        ctx.fillRect(27, 17, 2, 2);
      }));
    }
  }
};
