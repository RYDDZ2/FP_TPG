/**
 * gameConfig.js
 * Central balancing, story, chapters, stages, troops, enemies, elements,
 * reactions, challenges, and achievements configuration for Elemental Frontier.
 */
window.EF = window.EF || {};

window.EF.CONFIG = {
  WORLD_WIDTH: 640,
  WORLD_HEIGHT: 360,
  CANVAS_WIDTH: 960,
  CANVAS_HEIGHT: 540,
  RENDER_SCALE: 1.5,
  MAX_TROOP_LEVEL: 4,
  SELL_REFUND_RATE: 0.7,
  EARLY_WAVE_BONUS_GOLD: 20,
  PRIMAL_SKILL_COOLDOWN: 18,
  PRIMAL_SKILL_DAMAGE: 90,
  ENEMY_CHAIN_SPACING: 24,

  ELEMENTS: {
    neutral: {
      id: 'neutral',
      name: 'Neutral',
      short: 'NTR',
      key: '1',
      color: '#e0dcc8',
      glow: '#fff7d6',
      statusDuration: 0,
      desc: 'Pure kinetic arcane bolt. Bypasses all elemental immunities.'
    },
    ice: {
      id: 'ice',
      name: 'Ice',
      short: 'ICE',
      key: '2',
      color: '#7ee8fa',
      glow: '#d4f8ff',
      statusDuration: 5.5,
      desc: 'Chills foes slightly and combines with Water (Freeze) or Fire (Melt).'
    },
    water: {
      id: 'water',
      name: 'Water',
      short: 'WTR',
      key: '3',
      color: '#3b82f6',
      glow: '#93c5fd',
      statusDuration: 5.5,
      desc: 'Soaks foes. Combines with Ice (Freeze) or Lightning (Electro-Charged).'
    },
    fire: {
      id: 'fire',
      name: 'Fire',
      short: 'FIR',
      key: '4',
      color: '#ff6b35',
      glow: '#ffb703',
      statusDuration: 5.0,
      desc: 'Scorches foes. Combines with Ice (Melt) or Lightning (Overload).'
    },
    wind: {
      id: 'wind',
      name: 'Wind',
      short: 'WND',
      key: '5',
      color: '#52d681',
      glow: '#b7f7cc',
      statusDuration: 0,
      desc: 'Triggers Swirl on any elemental foe, spreading their status to nearby enemies.'
    },
    lightning: {
      id: 'lightning',
      name: 'Lightning',
      short: 'LGT',
      key: '6',
      color: '#c084fc',
      glow: '#fde047',
      statusDuration: 5.0,
      desc: 'High voltage strike. Combines with Fire (Overload) or Water (Electro-Charged).'
    }
  },

  REACTIONS: {
    freeze: {
      id: 'freeze',
      name: 'FREEZE',
      elements: ['ice', 'water'],
      color: '#9bf6ff',
      duration: 3.0,
      damageBonus: 18,
      desc: 'Freezes the target solid! Trailing enemies in the Zuma chain cannot pass a frozen foe.'
    },
    melt: {
      id: 'melt',
      name: 'MELT',
      elements: ['ice', 'fire'],
      color: '#ff9f1c',
      damageMultiplier: 2.6,
      damageBonus: 42,
      desc: 'Triggers an explosive thermal shock dealing massive single-target burst damage.'
    },
    swirl: {
      id: 'swirl',
      name: 'SWIRL',
      elements: ['wind', 'any'],
      color: '#6ef3a5',
      radius: 68,
      damageBonus: 24,
      maxTargets: 5,
      desc: 'Spreads the attached element to nearby enemies, chaining extra elemental reactions!'
    },
    overload: {
      id: 'overload',
      name: 'OVERLOAD',
      elements: ['fire', 'lightning'],
      color: '#ff595e',
      radius: 56,
      damageBonus: 55,
      pushback: 22,
      desc: 'Violent pyro-electric blast dealing heavy AoE damage and knocking the enemy chain back!'
    },
    electroCharged: {
      id: 'electroCharged',
      name: 'ELECTRO-CHARGED',
      elements: ['water', 'lightning'],
      color: '#a855f7',
      duration: 3.5,
      tickInterval: 0.7,
      tickDamage: 16,
      chainRadius: 72,
      maxChains: 3,
      desc: 'Deals continuous shock damage over time and arcs lightning to nearby soaked enemies.'
    }
  },

  TROOPS: {
    archer: {
      id: 'archer',
      role: 'Ranged DPS',
      element: 'neutral',
      cost: 50,
      damage: 14,
      attackSpeed: 1.5,
      range: 105,
      projSpeed: 290,
      tiers: [
        { level: 1, name: 'Archer', ability: 'Rapid neutral arrows (ignores elemental immunity).' },
        { level: 2, name: 'Elite Archer', ability: 'Twin Shot: fires 2 arrows per volley.' },
        { level: 3, name: 'Royal Archer', ability: 'Piercing Arrows: +25% Crit Chance & faster draw.' },
        { level: 4, name: 'Arcane Archer', ability: 'Starfall Volley: fires 3 high-crit arrows!' }
      ]
    },
    mage: {
      id: 'mage',
      role: 'Fire Magic DPS',
      element: 'fire',
      cost: 75,
      damage: 22,
      attackSpeed: 0.95,
      range: 100,
      projSpeed: 230,
      tiers: [
        { level: 1, name: 'Fire Mage', ability: 'Launches Fire orbs that inflict Fire status.' },
        { level: 2, name: 'Pyromancer', ability: 'Ember Splash: small AoE fire scorch on impact.' },
        { level: 3, name: 'Flame Archmage', ability: 'Ignite: deals bonus burn damage over 2s.' },
        { level: 4, name: 'Solar Sovereign', ability: 'Meteor Bolt: wide fire AoE + high Melt synergy.' }
      ]
    },
    iceMage: {
      id: 'iceMage',
      role: 'Crowd Control',
      element: 'ice',
      cost: 80,
      damage: 15,
      attackSpeed: 0.9,
      range: 98,
      projSpeed: 220,
      slowFactor: 0.65,
      slowDuration: 2.2,
      tiers: [
        { level: 1, name: 'Ice Mage', ability: 'Chills enemies (-35% speed) & applies Ice status.' },
        { level: 2, name: 'Frost Weaver', ability: 'Deeper Chill (-45% speed) & longer frost.' },
        { level: 3, name: 'Glacier Sage', ability: 'Frost Nova: hits up to 2 targets in range.' },
        { level: 4, name: 'Cryo Empress', ability: 'Permafrost Aura: strong slow + 3 targets.' }
      ]
    },
    cannonKnight: {
      id: 'cannonKnight',
      role: 'Area Damage',
      element: 'neutral',
      cost: 100,
      damage: 34,
      attackSpeed: 0.58,
      range: 92,
      projSpeed: 195,
      aoeRadius: 34,
      tiers: [
        { level: 1, name: 'Cannon Knight', ability: 'Heavy iron shells dealing splash AoE damage.' },
        { level: 2, name: 'Siege Knight', ability: 'Expanded blast radius (+12px AoE).' },
        { level: 3, name: 'Iron Bastion', ability: 'Concussion Shell: pushes enemies back slightly.' },
        { level: 4, name: 'Dreadnought', ability: 'Siege Barrage: massive blast & armor break.' }
      ]
    },
    windRanger: {
      id: 'windRanger',
      role: 'Elemental Support',
      element: 'wind',
      cost: 85,
      damage: 17,
      attackSpeed: 1.15,
      range: 112,
      projSpeed: 270,
      tiers: [
        { level: 1, name: 'Wind Ranger', ability: 'Gale blades trigger Swirl on elemental targets.' },
        { level: 2, name: 'Gale Striker', ability: 'Wider Swirl spread & higher wind speed.' },
        { level: 3, name: 'Tempest Scout', ability: 'Twin Gale: attacks 2 enemies simultaneously.' },
        { level: 4, name: 'Skyward Avatar', ability: 'Hurricane Volley: 3 targets + boosted Swirl dmg.' }
      ]
    },
    thunderMage: {
      id: 'thunderMage',
      role: 'Burst Chain DPS',
      element: 'lightning',
      cost: 110,
      damage: 28,
      attackSpeed: 0.8,
      range: 108,
      projSpeed: 320,
      chainCount: 2,
      tiers: [
        { level: 1, name: 'Thunder Mage', ability: 'Arcs lightning across 2 foes & applies Lightning.' },
        { level: 2, name: 'Storm Caller', ability: 'Arcs to 3 foes + triggers Electro-Charged/Overload.' },
        { level: 3, name: 'Volt Archon', ability: 'High voltage: 30% Critical Strike chance.' },
        { level: 4, name: 'Astral Conduit', ability: 'Chain Storm: strikes 4 foes with burst crits!' }
      ]
    }
  },

  LAUNCHER_UPGRADES: {
    damage: {
      id: 'damage',
      name: 'Runic Core Power',
      desc: 'Increases Primal Launcher base projectile damage (+7 per level).',
      baseCost: 70,
      costMult: 1.55,
      maxLevel: 6,
      perLevel: 7
    },
    fireRate: {
      id: 'fireRate',
      name: 'Chrono Trigger',
      desc: 'Increases firing speed (+14% fire rate per level).',
      baseCost: 75,
      costMult: 1.6,
      maxLevel: 5,
      perLevel: 0.14
    },
    projectileSpeed: {
      id: 'projectileSpeed',
      name: 'Gale Accelerator',
      desc: 'Boosts projectile travel velocity (+35 px/s per level).',
      baseCost: 60,
      costMult: 1.5,
      maxLevel: 5,
      perLevel: 35
    },
    elementalMastery: {
      id: 'elementalMastery',
      name: 'Elemental Mastery',
      desc: 'Amplifies all Elemental Reaction damage & duration (+22% per level).',
      baseCost: 90,
      costMult: 1.65,
      maxLevel: 5,
      perLevel: 0.22
    },
    multiShot: {
      id: 'multiShot',
      name: 'Prism Splitter',
      desc: 'Fires additional parallel orbs (+1 orb per level, max 3).',
      baseCost: 160,
      costMult: 2.2,
      maxLevel: 2,
      perLevel: 1
    },
    critChance: {
      id: 'critChance',
      name: 'Astral Precision',
      desc: 'Adds Critical Hit chance (+10% chance per level for 1.75x damage).',
      baseCost: 85,
      costMult: 1.6,
      maxLevel: 5,
      perLevel: 0.1
    }
  },

  // Kurva kesulitan campaign (ubah angka di sini untuk menyetel balance)
  DIFFICULTY: {
    baseHp: 1.0,        // pengali HP stage pertama
    hpPerStage: 0.03,   // +3% HP tiap stage berikutnya
    hpPerWave: 0.05,    // +5% HP tiap wave di dalam stage
    baseSpeed: 1.0,
    speedPerStage: 0.008, // +0.8% kecepatan tiap stage
    goldFactor: 0.9     // gold awal dikurangi 10%
  },

  ENEMIES: {
    goblin: {
      id: 'goblin', name: 'Goblin Raider', hp: 42, speed: 46, gold: 10, livesCost: 1,
      element: null, radius: 11, ability: 'Fast swarm unit.',
      desc: 'Quick vanguard scout of Malekith’s goblin tribes.'
    },
    goblinArcher: {
      id: 'goblinArcher', name: 'Goblin Archer', hp: 48, speed: 37, gold: 13, livesCost: 1,
      element: null, radius: 11, ability: 'Ranged Ambush: briefly disrupts a nearby troop every 5.5s.',
      desc: 'Fires cursed arrows at defending troops to slow their reload briefly.'
    },
    orc: {
      id: 'orc', name: 'Armored Orc', hp: 125, speed: 25, gold: 18, livesCost: 2,
      element: null, radius: 12, armor: 5, ability: 'Iron Hide: reduces flat physical/basic damage by 5.',
      desc: 'Heavy brute clad in iron plates. Weak to Melt and Overload.'
    },
    skeletonWarrior: {
      id: 'skeletonWarrior', name: 'Skeleton Warrior', hp: 72, speed: 34, gold: 15, livesCost: 1,
      element: null, radius: 11, reviveChance: 0.35, ability: 'Undying Bone: 35% chance to revive once unless slain by Melt/Overload.',
      desc: 'Risen soldier animated by necromantic sparks.'
    },
    iceGoblin: {
      id: 'iceGoblin', name: 'Ice Goblin', hp: 68, speed: 42, gold: 14, livesCost: 1,
      element: 'ice', radius: 11, ability: 'Ice Immunity. Hit with Fire for Melt!',
      desc: 'Frost-infused goblin thriving inFrozen Dominion blizzards.'
    },
    waterElemental: {
      id: 'waterElemental', name: 'Water Elemental', hp: 96, speed: 34, gold: 18, livesCost: 1,
      element: 'water', radius: 11, ability: 'Water Immunity. Hit with Ice to Freeze or Lightning for Electro-Charged!',
      desc: 'Living tide spirit that conducts electricity and freezes easily.'
    },
    frostWolf: {
      id: 'frostWolf', name: 'Frost Wolf', hp: 85, speed: 52, gold: 17, livesCost: 1,
      element: 'ice', radius: 11, ability: 'Ice Immunity & Sprint: very high movement speed.',
      desc: 'Pack predator of the northern peaks.'
    },
    iceGolem: {
      id: 'iceGolem', name: 'Ice Golem', hp: 230, speed: 21, gold: 28, livesCost: 2,
      element: 'ice', radius: 15, isLarge: true, armor: 6, ability: 'Ice Immunity & Frost Armor.',
      desc: 'Towering glacier construct shattered best by Fire Melt.'
    },
    fireOrc: {
      id: 'fireOrc', name: 'Fire Orc', hp: 135, speed: 31, gold: 20, livesCost: 2,
      element: 'fire', radius: 12, ability: 'Fire Immunity. Vulnerable to Ice Melt & Lightning Overload.',
      desc: 'Berserker forged in volcanic ash.'
    },
    fireElemental: {
      id: 'fireElemental', name: 'Fire Elemental', hp: 110, speed: 37, gold: 21, livesCost: 1,
      element: 'fire', radius: 11, ability: 'Fire Immunity. Explodes into Overload with Lightning!',
      desc: 'Volatile living flame.'
    },
    flameKnight: {
      id: 'flameKnight', name: 'Flame Knight', hp: 220, speed: 27, gold: 30, livesCost: 2,
      element: 'fire', radius: 15, isLarge: true, armor: 7, ability: 'Fire Immunity & Blazing Plate.',
      desc: 'Elite vanguard of the Burning Wastes.'
    },
    lavaBeast: {
      id: 'lavaBeast', name: 'Lava Beast', hp: 310, speed: 22, gold: 38, livesCost: 3,
      element: 'fire', radius: 16, isLarge: true, armor: 8, ability: 'Fire Immunity & Molten Core (regenerates slowly unless chilled).',
      desc: 'Colossal magma hound guarding the Fire Core.'
    },
    windHarpy: {
      id: 'windHarpy', name: 'Storm Harpy', hp: 105, speed: 50, gold: 22, livesCost: 1,
      element: 'wind', radius: 11, ability: 'Wind Immunity & High Aerial Speed.',
      desc: 'Swift winged terror riding howling tempests.'
    },
    thunderKnight: {
      id: 'thunderKnight', name: 'Thunder Knight', hp: 235, speed: 32, gold: 34, livesCost: 2,
      element: 'lightning', radius: 15, isLarge: true, armor: 6, ability: 'Lightning Immunity & Storm Shield.',
      desc: 'Armored tempest paladin charged with storm energy.'
    },
    electricElemental: {
      id: 'electricElemental', name: 'Electric Elemental', hp: 145, speed: 41, gold: 26, livesCost: 2,
      element: 'lightning', radius: 12, ability: 'Lightning Immunity. Hit with Fire for Overload!',
      desc: 'Crackling spark sprite born of pure lightning.'
    },
    voidKnight: {
      id: 'voidKnight', name: 'Elite Void Knight', hp: 340, speed: 29, gold: 45, livesCost: 3,
      element: null, radius: 15, isLarge: true, armor: 10, ability: 'Void Surge: periodically dashes slightly & resists 20% raw dmg.',
      desc: 'Malekith’s sworn dark templar.'
    },
    corruptedElemental: {
      id: 'corruptedElemental', name: 'Corrupted Elemental', hp: 260, speed: 35, gold: 38, livesCost: 2,
      element: null, radius: 12, dmgReduction: 0.25, ability: 'Abyssal Veil: 25% damage reduction; reactions deal full bonus!',
      desc: 'Elemental spirit twisted by Void Essence.'
    },
    voidBeast: {
      id: 'voidBeast', name: 'Void Beast', hp: 460, speed: 22, gold: 55, livesCost: 4,
      element: null, radius: 16, isLarge: true, dmgReduction: 0.35, ability: 'Thick Void Hide: 35% damage reduction.',
      desc: 'Behemoth summoned from the Rift of Shadows.'
    },

    // BOSSES
    bossWarlord: {
      id: 'bossWarlord', name: 'Grommash, Iron Warlord', hp: 1100, speed: 18, gold: 180, livesCost: 10,
      element: null, radius: 18, armor: 8, isBoss: true, bossType: 'chapter1',
      ability: 'War Cry (speeds minions) & Heavy Slam (stuns a troop briefly).',
      desc: 'Commander of the Fallen Kingdom invasion force.'
    },
    bossFrostMonarch: {
      id: 'bossFrostMonarch', name: 'Vaelor, Frost Monarch', hp: 1650, speed: 18, gold: 230, livesCost: 10,
      element: 'ice', radius: 18, armor: 8, isBoss: true, bossType: 'chapter2',
      ability: 'Ice Immunity, Blizzard Chill (slows troops) & Ice Guard Summon.',
      desc: 'Usurper of the Frozen Dominion Core.'
    },
    bossMagmaColossus: {
      id: 'bossMagmaColossus', name: 'Ignarok, Magma Colossus', hp: 2300, speed: 16, gold: 280, livesCost: 10,
      element: 'fire', radius: 19, armor: 10, isBoss: true, bossType: 'chapter3',
      ability: 'Fire Immunity, Molten Shield & Lava Minion Summon.',
      desc: 'Living volcano forged by Malekith.'
    },
    bossTempestArchon: {
      id: 'bossTempestArchon', name: 'Zephyra, Tempest Archon', hp: 2900, speed: 21, gold: 340, livesCost: 10,
      element: 'lightning', radius: 18, armor: 8, isBoss: true, bossType: 'chapter4',
      ability: 'Lightning Immunity, Storm Surge & Harpy Summons.',
      desc: 'Fallen guardian of the Storm of Chaos.'
    },
    malekith: {
      id: 'malekith', name: 'Malekith, Void Sovereign', hp: 4800, speed: 15, gold: 600, livesCost: 20,
      element: null, radius: 22, armor: 10, isBoss: true, bossType: 'malekith',
      ability: 'Void Blast, Dark Corruption, Summon Minions, Void Shield & Elemental Disruption.',
      desc: 'Master of Void Essence seeking absolute dominion over Aetheria.'
    }
  },

  CHAPTERS: [
    {
      id: 1,
      title: 'Chapter 1: The Fallen Kingdom',
      biome: 'forest',
      subtitle: 'Green Plains, Ancient Woods & Royal Ruins',
      desc: 'Malekith’s vanguard storms the human borders. Master the Primal Launcher and rally your first defenders.',
      coreReward: 'Aether Spark',
      stages: [
        {
          id: '1-1', name: 'Whispering Woods', tutorial: true,
          startGold: 180, lives: 20,
          paths: [
            [[0, 100], [160, 100], [160, 220], [380, 220], [380, 110], [610, 110]]
          ],
          slots: [
            [105, 55], [215, 145], [270, 175], [330, 175], [435, 160], [500, 65], [105, 155], [495, 165]
          ],
          launcherPos: [320, 315],
          waves: [
            { type: 'Normal Wave', interval: 1.1, groups: [{ enemy: 'goblin', count: 7 }] },
            { type: 'Mixed Wave', interval: 0.95, groups: [{ enemy: 'goblin', count: 6 }, { enemy: 'goblinArcher', count: 3 }] },
            { type: 'Armored Wave', interval: 1.0, groups: [{ enemy: 'goblin', count: 6 }, { enemy: 'orc', count: 3 }] }
          ],
          introDialogue: [
            { speaker: 'Lyra', role: 'Royal Strategist', portrait: 'lyra', text: 'Commander! Goblin scouts have breached the Whispering Woods!' },
            { speaker: 'Commander', role: 'Primal Wielder', portrait: 'commander', text: 'The Primal Launcher resonates with Aetheria’s five elements. Let’s hold the line!' },
            { speaker: 'Lyra', role: 'Royal Strategist', portrait: 'lyra', text: 'Aim with your mouse, summon Archers on stone pads, and merge identical troops to evolve them!' }
          ]
        },
        {
          id: '1-2', name: 'Shattered Bridge',
          startGold: 200, lives: 20,
          paths: [
            [[0, 75], [210, 75], [210, 235], [430, 235], [430, 95], [610, 95]]
          ],
          slots: [
            [120, 125], [160, 175], [265, 185], [320, 185], [375, 185], [485, 145], [290, 80], [520, 195]
          ],
          launcherPos: [320, 315],
          waves: [
            { type: 'Fast Wave', interval: 0.85, groups: [{ enemy: 'goblin', count: 10 }] },
            { type: 'Undead Wave', interval: 0.95, groups: [{ enemy: 'skeletonWarrior', count: 6 }, { enemy: 'goblinArcher', count: 4 }] },
            { type: 'Armored Wave', interval: 1.0, groups: [{ enemy: 'orc', count: 5 }, { enemy: 'skeletonWarrior', count: 5 }] },
            { type: 'Mixed Wave', interval: 0.85, groups: [{ enemy: 'goblin', count: 8 }, { enemy: 'orc', count: 4 }, { enemy: 'goblinArcher', count: 4 }] }
          ],
          introDialogue: [
            { speaker: 'Lyra', role: 'Royal Strategist', portrait: 'lyra', text: 'Skeleton Warriors! Their bones reassemble unless blasted by Melt or Overload!' },
            { speaker: 'Commander', role: 'Primal Wielder', portrait: 'commander', text: 'Then we combine Fire, Ice, and Lightning. Nothing will cross this bridge!' }
          ]
        },
        {
          id: '1-3', name: 'Citadel Gate (Boss)',
          startGold: 240, lives: 20,
          paths: [
            [[0, 85], [190, 85], [190, 235], [320, 235], [320, 125], [610, 125]],
            [[0, 225], [120, 225], [120, 150], [260, 150], [260, 235], [320, 235], [320, 125], [610, 125]]
          ],
          slots: [
            [80, 120], [140, 195], [240, 100], [270, 190], [375, 175], [450, 75], [510, 175], [390, 75]
          ],
          launcherPos: [320, 315],
          waves: [
            { type: 'Dual Spawn Wave', interval: 0.9, groups: [{ enemy: 'goblin', count: 10 }, { enemy: 'goblinArcher', count: 4 }] },
            { type: 'Armored Wave', interval: 0.95, groups: [{ enemy: 'orc', count: 6 }, { enemy: 'skeletonWarrior', count: 6 }] },
            { type: 'Mixed Wave', interval: 0.85, groups: [{ enemy: 'goblin', count: 10 }, { enemy: 'orc', count: 5 }, { enemy: 'skeletonWarrior', count: 5 }] },
            { type: 'Boss Wave', interval: 1.0, groups: [{ enemy: 'goblin', count: 6 }, { enemy: 'orc', count: 3 }, { enemy: 'bossWarlord', count: 1 }] }
          ],
          introDialogue: [
            { speaker: 'Grommash', role: 'Iron Warlord', portrait: 'warlord', text: 'PUNY HUMANS! Two flanks will crush your precious gate!' },
            { speaker: 'Lyra', role: 'Royal Strategist', portrait: 'lyra', text: 'Enemies are attacking from TWO spawn portals now! Watch both lanes!' },
            { speaker: 'Commander', role: 'Primal Wielder', portrait: 'commander', text: 'Let them come. Together with our troops, we reclaim the Aether Spark!' }
          ]
        }
      ]
    },
    {
      id: 2,
      title: 'Chapter 2: Frozen Dominion',
      biome: 'snow',
      subtitle: 'Snowy Peaks & Glacial Fortress',
      desc: 'Journey north where the Frost Core lies frozen. Master Ice + Water Freeze reactions to halt fast Frost Wolves.',
      coreReward: 'Frost Core',
      stages: [
        {
          id: '2-1', name: 'Glacial Pass',
          startGold: 240, lives: 20,
          paths: [
            [[0, 120], [180, 65], [340, 215], [490, 85], [610, 130]]
          ],
          slots: [
            [115, 165], [180, 125], [260, 95], [335, 150], [415, 195], [485, 145], [240, 200], [545, 75]
          ],
          launcherPos: [320, 315],
          waves: [
            { type: 'Elemental Wave', interval: 0.9, groups: [{ enemy: 'iceGoblin', count: 8 }, { enemy: 'waterElemental', count: 4 }] },
            { type: 'Fast Wave', interval: 0.8, groups: [{ enemy: 'frostWolf', count: 9 }, { enemy: 'iceGoblin', count: 5 }] },
            { type: 'Armored Wave', interval: 1.0, groups: [{ enemy: 'iceGolem', count: 4 }, { enemy: 'waterElemental', count: 6 }] },
            { type: 'Mixed Wave', interval: 0.85, groups: [{ enemy: 'frostWolf', count: 8 }, { enemy: 'iceGolem', count: 3 }, { enemy: 'iceGoblin', count: 6 }] }
          ],
          introDialogue: [
            { speaker: 'Sage Ignis', role: 'Archmage of Aetheria', portrait: 'sage', text: 'Ice Goblins and Frost Wolves are immune to Ice! Use Water to Freeze them or Fire to Melt!' },
            { speaker: 'Commander', role: 'Primal Wielder', portrait: 'commander', text: 'When one enemy Freezes, the whole Zuma chain behind them stalls. Time to shatter them!' }
          ]
        },
        {
          id: '2-2', name: 'Mirror Lake',
          startGold: 270, lives: 20,
          paths: [
            [[0, 75], [250, 75], [250, 175], [610, 175]],
            [[0, 235], [250, 235], [250, 175], [610, 175]]
          ],
          slots: [
            [110, 130], [190, 130], [110, 185], [315, 120], [385, 225], [455, 120], [525, 225], [315, 225]
          ],
          launcherPos: [320, 315],
          waves: [
            { type: 'Elemental Wave', interval: 0.85, groups: [{ enemy: 'waterElemental', count: 10 }, { enemy: 'iceGoblin', count: 6 }] },
            { type: 'Fast Wave', interval: 0.78, groups: [{ enemy: 'frostWolf', count: 12 }] },
            { type: 'Heavy Wave', interval: 0.95, groups: [{ enemy: 'iceGolem', count: 5 }, { enemy: 'waterElemental', count: 6 }] },
            { type: 'Mixed Wave', interval: 0.8, groups: [{ enemy: 'frostWolf', count: 8 }, { enemy: 'iceGolem', count: 4 }, { enemy: 'goblinArcher', count: 5 }] }
          ],
          introDialogue: [
            { speaker: 'Lyra', role: 'Royal Strategist', portrait: 'lyra', text: 'Water Elementals surge along Mirror Lake! Lightning triggers Electro-Charged chains across them!' },
            { speaker: 'Commander', role: 'Primal Wielder', portrait: 'commander', text: 'Thunder Mages and Ice + Water combos will lock this valley down!' }
          ]
        },
        {
          id: '2-3', name: 'Frost Citadel (Boss)',
          startGold: 310, lives: 20,
          paths: [
            [[0, 70], [170, 70], [170, 155], [440, 155], [440, 95], [610, 95]],
            [[0, 235], [270, 235], [270, 155], [440, 155], [440, 95], [610, 95]]
          ],
          slots: [
            [95, 120], [115, 190], [220, 105], [320, 105], [350, 205], [495, 150], [545, 50], [215, 195]
          ],
          launcherPos: [320, 315],
          waves: [
            { type: 'Elemental Wave', interval: 0.85, groups: [{ enemy: 'iceGoblin', count: 10 }, { enemy: 'waterElemental', count: 6 }] },
            { type: 'Fast Wave', interval: 0.75, groups: [{ enemy: 'frostWolf', count: 12 }, { enemy: 'iceGolem', count: 3 }] },
            { type: 'Mixed Wave', interval: 0.85, groups: [{ enemy: 'iceGolem', count: 5 }, { enemy: 'frostWolf', count: 8 }, { enemy: 'waterElemental', count: 6 }] },
            { type: 'Boss Wave', interval: 0.95, groups: [{ enemy: 'iceGoblin', count: 6 }, { enemy: 'iceGolem', count: 2 }, { enemy: 'bossFrostMonarch', count: 1 }] }
          ],
          introDialogue: [
            { speaker: 'Vaelor', role: 'Frost Monarch', portrait: 'warlord', text: 'The Frost Core belongs to Malekith! Your flame will flicker out in eternal winter!' },
            { speaker: 'Sage Ignis', role: 'Archmage of Aetheria', portrait: 'sage', text: 'Vaelor is immune to Ice. Unleash Fire Melt and Overload to shatter his armor!' }
          ]
        }
      ]
    },
    {
      id: 3,
      title: 'Chapter 3: The Burning Wastes',
      biome: 'volcano',
      subtitle: 'Scorched Desert, Magma Vents & Obsidian Fort',
      desc: 'Enter the volcanic badlands. Counter fiery hordes with Ice Melt and Water reactions.',
      coreReward: 'Ember Core',
      stages: [
        {
          id: '3-1', name: 'Ashen Canyon',
          startGold: 290, lives: 20,
          paths: [
            [[0, 95], [140, 95], [140, 225], [320, 225], [320, 75], [480, 75], [480, 195], [610, 195]]
          ],
          slots: [
            [80, 150], [195, 170], [260, 170], [260, 95], [385, 135], [420, 200], [540, 130], [540, 240]
          ],
          launcherPos: [320, 315],
          waves: [
            { type: 'Elemental Wave', interval: 0.85, groups: [{ enemy: 'fireOrc', count: 8 }, { enemy: 'fireElemental', count: 5 }] },
            { type: 'Heavy Wave', interval: 0.9, groups: [{ enemy: 'flameKnight', count: 5 }, { enemy: 'fireOrc', count: 6 }] },
            { type: 'Mixed Wave', interval: 0.85, groups: [{ enemy: 'fireElemental', count: 8 }, { enemy: 'lavaBeast', count: 3 }] },
            { type: 'Elemental Wave', interval: 0.8, groups: [{ enemy: 'flameKnight', count: 6 }, { enemy: 'fireElemental', count: 8 }, { enemy: 'orc', count: 4 }] }
          ],
          introDialogue: [
            { speaker: 'Sage Ignis', role: 'Archmage of Aetheria', portrait: 'sage', text: 'The Burning Wastes! Fire Orcs and Fire Elementals shrug off Fire attacks.' },
            { speaker: 'Commander', role: 'Primal Wielder', portrait: 'commander', text: 'Then Ice for Melt, Lightning for Overload, and Wind to spread chaos!' }
          ]
        },
        {
          id: '3-2', name: 'Caldera Crossing',
          startGold: 320, lives: 20,
          paths: [
            [[0, 65], [290, 65], [290, 155], [610, 155]],
            [[0, 235], [200, 235], [200, 155], [610, 155]]
          ],
          slots: [
            [115, 115], [140, 190], [245, 110], [245, 205], [360, 105], [430, 205], [500, 105], [555, 205]
          ],
          launcherPos: [320, 315],
          waves: [
            { type: 'Elemental Wave', interval: 0.8, groups: [{ enemy: 'fireElemental', count: 10 }, { enemy: 'fireOrc', count: 6 }] },
            { type: 'Armored Wave', interval: 0.9, groups: [{ enemy: 'flameKnight', count: 7 }, { enemy: 'lavaBeast', count: 3 }] },
            { type: 'Mixed Wave', interval: 0.8, groups: [{ enemy: 'fireOrc', count: 10 }, { enemy: 'skeletonWarrior', count: 8 }, { enemy: 'lavaBeast', count: 3 }] },
            { type: 'Elemental Wave', interval: 0.78, groups: [{ enemy: 'flameKnight', count: 6 }, { enemy: 'fireElemental', count: 10 }] }
          ],
          introDialogue: [
            { speaker: 'Lyra', role: 'Royal Strategist', portrait: 'lyra', text: 'Lava Beasts regenerate slowly unless cooled with Ice or Water!' },
            { speaker: 'Commander', role: 'Primal Wielder', portrait: 'commander', text: 'Ice Mages, hold the caldera junction. We will extinguish them!' }
          ]
        },
        {
          id: '3-3', name: 'Obsidian Spire (Boss)',
          startGold: 360, lives: 20,
          paths: [
            [[0, 75], [160, 75], [160, 165], [450, 165], [450, 90], [610, 90]],
            [[0, 230], [280, 230], [280, 165], [450, 165], [450, 90], [610, 90]]
          ],
          slots: [
            [90, 125], [115, 185], [220, 115], [335, 115], [360, 215], [505, 150], [545, 48], [210, 200]
          ],
          launcherPos: [320, 315],
          waves: [
            { type: 'Elemental Wave', interval: 0.8, groups: [{ enemy: 'fireOrc', count: 10 }, { enemy: 'fireElemental', count: 8 }] },
            { type: 'Heavy Wave', interval: 0.88, groups: [{ enemy: 'flameKnight', count: 6 }, { enemy: 'lavaBeast', count: 4 }] },
            { type: 'Mixed Wave', interval: 0.8, groups: [{ enemy: 'flameKnight', count: 6 }, { enemy: 'fireElemental', count: 8 }, { enemy: 'lavaBeast', count: 4 }] },
            { type: 'Boss Wave', interval: 0.9, groups: [{ enemy: 'fireOrc', count: 6 }, { enemy: 'flameKnight', count: 2 }, { enemy: 'bossMagmaColossus', count: 1 }] }
          ],
          introDialogue: [
            { speaker: 'Ignarok', role: 'Magma Colossus', portrait: 'warlord', text: 'ASHES AND CINDERS! None survive the Obsidian Spire!' },
            { speaker: 'Commander', role: 'Primal Wielder', portrait: 'commander', text: 'Two Elemental Cores recovered, three more to go. Fire the Melt barrage!' }
          ]
        }
      ]
    },
    {
      id: 4,
      title: 'Chapter 4: Storm of Chaos',
      biome: 'storm',
      subtitle: 'Sky Islands & Perpetual Tempest',
      desc: 'High above Aetheria, Wind Harpies and Thunder Knights strike from three skyways. Unleash Swirl, Overload, and Electro-Charged!',
      coreReward: 'Tempest & Volt Cores',
      stages: [
        {
          id: '4-1', name: 'Skyward Causeway',
          startGold: 350, lives: 20,
          paths: [
            [[0, 75], [220, 75], [220, 160], [610, 160]],
            [[0, 225], [220, 225], [220, 160], [610, 160]]
          ],
          slots: [
            [120, 125], [160, 180], [280, 105], [280, 210], [380, 105], [450, 210], [520, 105], [560, 210]
          ],
          launcherPos: [320, 315],
          waves: [
            { type: 'Fast Wave', interval: 0.72, groups: [{ enemy: 'windHarpy', count: 12 }, { enemy: 'electricElemental', count: 5 }] },
            { type: 'Elemental Wave', interval: 0.8, groups: [{ enemy: 'thunderKnight', count: 6 }, { enemy: 'waterElemental', count: 6 }] },
            { type: 'Mixed Wave', interval: 0.76, groups: [{ enemy: 'windHarpy', count: 10 }, { enemy: 'electricElemental', count: 8 }, { enemy: 'thunderKnight', count: 4 }] },
            { type: 'Storm Wave', interval: 0.75, groups: [{ enemy: 'thunderKnight', count: 7 }, { enemy: 'windHarpy', count: 10 }, { enemy: 'iceGolem', count: 3 }] }
          ],
          introDialogue: [
            { speaker: 'Lyra', role: 'Royal Strategist', portrait: 'lyra', text: 'Storm Harpies fly fast and ignore Wind! Freeze them solid with Ice + Water!' },
            { speaker: 'Sage Ignis', role: 'Archmage of Aetheria', portrait: 'sage', text: 'And remember: Wind Rangers spread Fire, Ice, Water, and Lightning via Swirl!' }
          ]
        },
        {
          id: '4-2', name: 'Thunder Bastion',
          startGold: 380, lives: 20,
          paths: [
            [[0, 60], [260, 60], [340, 150], [610, 150]],
            [[0, 150], [340, 150], [610, 150]],
            [[0, 240], [260, 240], [340, 150], [610, 150]]
          ],
          slots: [
            [110, 105], [110, 195], [210, 105], [210, 195], [340, 95], [430, 200], [500, 95], [550, 200]
          ],
          launcherPos: [320, 315],
          waves: [
            { type: 'Triple Lane Wave', interval: 0.78, groups: [{ enemy: 'windHarpy', count: 12 }, { enemy: 'electricElemental', count: 8 }] },
            { type: 'Armored Wave', interval: 0.84, groups: [{ enemy: 'thunderKnight', count: 8 }, { enemy: 'flameKnight', count: 4 }] },
            { type: 'Mixed Wave', interval: 0.75, groups: [{ enemy: 'windHarpy', count: 12 }, { enemy: 'thunderKnight', count: 6 }, { enemy: 'waterElemental', count: 8 }] },
            { type: 'Chaos Wave', interval: 0.72, groups: [{ enemy: 'electricElemental', count: 10 }, { enemy: 'thunderKnight', count: 6 }, { enemy: 'lavaBeast', count: 3 }] }
          ],
          introDialogue: [
            { speaker: 'Commander', role: 'Primal Wielder', portrait: 'commander', text: 'Three sky bridges converge at the Bastion! Place Splash & Wind troops near the choke point!' }
          ]
        },
        {
          id: '4-3', name: 'Eye of the Tempest (Boss)',
          startGold: 420, lives: 20,
          paths: [
            [[0, 65], [180, 65], [240, 155], [460, 155], [520, 105], [610, 105]],
            [[0, 235], [180, 235], [240, 155], [460, 155], [520, 105], [610, 105]]
          ],
          slots: [
            [95, 120], [95, 180], [200, 110], [295, 105], [350, 205], [420, 105], [510, 190], [295, 205]
          ],
          launcherPos: [320, 315],
          waves: [
            { type: 'Fast Wave', interval: 0.72, groups: [{ enemy: 'windHarpy', count: 14 }, { enemy: 'electricElemental', count: 8 }] },
            { type: 'Elemental Wave', interval: 0.8, groups: [{ enemy: 'thunderKnight', count: 8 }, { enemy: 'fireElemental', count: 8 }] },
            { type: 'Mixed Wave', interval: 0.75, groups: [{ enemy: 'thunderKnight', count: 7 }, { enemy: 'windHarpy', count: 10 }, { enemy: 'lavaBeast', count: 3 }] },
            { type: 'Boss Wave', interval: 0.88, groups: [{ enemy: 'windHarpy', count: 8 }, { enemy: 'thunderKnight', count: 3 }, { enemy: 'bossTempestArchon', count: 1 }] }
          ],
          introDialogue: [
            { speaker: 'Zephyra', role: 'Tempest Archon', portrait: 'warlord', text: 'None may claim the sky! Witness the fury of Lightning and Gale!' },
            { speaker: 'Commander', role: 'Primal Wielder', portrait: 'commander', text: 'Defeat Zephyra and we unite all five Elemental Cores before Malekith’s sanctum!' }
          ]
        }
      ]
    },
    {
      id: 5,
      title: 'Chapter 5: The Void Awakening',
      biome: 'void',
      subtitle: 'Corrupted Sanctum & Malekith’s Throne',
      desc: 'Confront the Void Essence at the heart of darkness. Combine every troop merge and elemental reaction to defeat Malekith!',
      coreReward: 'Heart of Aetheria',
      stages: [
        {
          id: '5-1', name: 'Void Outskirts',
          startGold: 420, lives: 20,
          paths: [
            [[0, 70], [220, 70], [220, 155], [440, 155], [440, 90], [610, 90]],
            [[0, 235], [220, 235], [220, 155], [440, 155], [440, 90], [610, 90]]
          ],
          slots: [
            [115, 120], [115, 185], [275, 105], [335, 205], [395, 105], [495, 150], [545, 55], [275, 205]
          ],
          launcherPos: [320, 315],
          waves: [
            { type: 'Void Wave', interval: 0.8, groups: [{ enemy: 'corruptedElemental', count: 8 }, { enemy: 'voidKnight', count: 4 }] },
            { type: 'Mixed Wave', interval: 0.75, groups: [{ enemy: 'windHarpy', count: 10 }, { enemy: 'voidKnight', count: 5 }, { enemy: 'fireElemental', count: 6 }] },
            { type: 'Heavy Wave', interval: 0.82, groups: [{ enemy: 'voidBeast', count: 4 }, { enemy: 'corruptedElemental', count: 8 }] },
            { type: 'Chaos Wave', interval: 0.74, groups: [{ enemy: 'voidKnight', count: 7 }, { enemy: 'voidBeast', count: 4 }, { enemy: 'thunderKnight', count: 5 }] }
          ],
          introDialogue: [
            { speaker: 'Sage Ignis', role: 'Archmage of Aetheria', portrait: 'sage', text: 'Void Beasts resist raw attacks by 35%! Only Elemental Reactions tear through Void Essence!' },
            { speaker: 'Commander', role: 'Primal Wielder', portrait: 'commander', text: 'Every Core burns within the Primal Launcher. Advance into the Rift!' }
          ]
        },
        {
          id: '5-2', name: 'Rift Labyrinth',
          startGold: 460, lives: 20,
          paths: [
            [[0, 60], [250, 60], [320, 150], [610, 150]],
            [[0, 150], [320, 150], [610, 150]],
            [[0, 240], [250, 240], [320, 150], [610, 150]]
          ],
          slots: [
            [115, 105], [115, 195], [215, 105], [215, 195], [360, 100], [420, 200], [490, 100], [545, 200]
          ],
          launcherPos: [320, 315],
          waves: [
            { type: 'Triple Void Wave', interval: 0.76, groups: [{ enemy: 'corruptedElemental', count: 10 }, { enemy: 'voidKnight', count: 6 }] },
            { type: 'Armored Wave', interval: 0.8, groups: [{ enemy: 'voidBeast', count: 5 }, { enemy: 'iceGolem', count: 4 }, { enemy: 'flameKnight', count: 4 }] },
            { type: 'Elemental Surge', interval: 0.72, groups: [{ enemy: 'electricElemental', count: 10 }, { enemy: 'waterElemental', count: 10 }, { enemy: 'voidKnight', count: 6 }] },
            { type: 'Final Vanguard', interval: 0.72, groups: [{ enemy: 'voidBeast', count: 6 }, { enemy: 'voidKnight', count: 8 }, { enemy: 'corruptedElemental', count: 8 }] }
          ],
          introDialogue: [
            { speaker: 'Malekith', role: 'The Void Sovereign', portrait: 'malekith', text: 'Impressive, Commander... You survived my generals. Come, witness the abyss itself!' },
            { speaker: 'Lyra', role: 'Royal Strategist', portrait: 'lyra', text: 'Clear the Rift Labyrinth and we reach Malekith’s throne room!' }
          ]
        },
        {
          id: '5-3', name: 'Throne of Shadows (FINAL BOSS)',
          startGold: 540, lives: 25,
          paths: [
            [[0, 75], [170, 75], [230, 160], [440, 160], [440, 100], [610, 100]],
            [[0, 230], [170, 230], [230, 160], [440, 160], [440, 100], [610, 100]]
          ],
          slots: [
            [95, 125], [95, 180], [200, 110], [285, 108], [345, 208], [395, 108], [505, 155], [545, 52], [285, 208]
          ],
          launcherPos: [320, 315],
          waves: [
            { type: 'Void Vanguard', interval: 0.75, groups: [{ enemy: 'corruptedElemental', count: 10 }, { enemy: 'voidKnight', count: 6 }] },
            { type: 'Abyssal Legion', interval: 0.78, groups: [{ enemy: 'voidBeast', count: 5 }, { enemy: 'thunderKnight', count: 5 }, { enemy: 'flameKnight', count: 5 }] },
            { type: 'Void Storm', interval: 0.72, groups: [{ enemy: 'windHarpy', count: 12 }, { enemy: 'voidKnight', count: 6 }, { enemy: 'voidBeast', count: 4 }] },
            { type: 'FINAL BOSS: MALEKITH', interval: 0.85, groups: [{ enemy: 'voidKnight', count: 4 }, { enemy: 'corruptedElemental', count: 6 }, { enemy: 'malekith', count: 1 }] }
          ],
          introDialogue: [
            { speaker: 'Malekith', role: 'The Void Sovereign', portrait: 'malekith', text: 'So the bearer of the Primal Launcher stands before me! Hand over the five Cores!' },
            { speaker: 'Commander', role: 'Primal Wielder', portrait: 'commander', text: 'Never! Ice, Water, Fire, Wind, and Lightning stand united for Aetheria!' },
            { speaker: 'Malekith', role: 'The Void Sovereign', portrait: 'malekith', text: 'Fool! Behold VOID ESSENCE! Let darkness consume your light!' }
          ],
          victoryDialogue: [
            { speaker: 'Malekith', role: 'The Void Sovereign', portrait: 'malekith', text: 'Impossible... the five elements... harmonizing together... NOOO!' },
            { speaker: 'Sage Ignis', role: 'Archmage of Aetheria', portrait: 'sage', text: 'The Void Shield shatters! The five Elemental Cores return to their sanctuaries!' },
            { speaker: 'Lyra', role: 'Royal Strategist', portrait: 'lyra', text: 'Peace dawns once more over Aetheria, Commander. Your legend will echo forever!' }
          ]
        }
      ]
    },
    {
      id: 6,
      title: 'Secret Chapter: Astral Sanctum',
      biome: 'void',
      subtitle: 'Hidden Explorer Shrine (Unlocks at 12★ or 4 Reactions Discovered)',
      desc: 'An ancient hidden trial discovered by true Explorers of Aetheria. High rewards & rare tactical challenge!',
      coreReward: 'Astral Crown',
      isSecret: true,
      stages: [
        {
          id: 'S-1', name: 'Astral Convergence',
          startGold: 520, lives: 20,
          paths: [
            [[0, 65], [220, 65], [320, 155], [610, 155]],
            [[0, 240], [220, 240], [320, 155], [610, 155]]
          ],
          slots: [
            [110, 120], [110, 185], [210, 120], [210, 185], [360, 100], [420, 210], [490, 100], [550, 210]
          ],
          launcherPos: [320, 315],
          waves: [
            { type: 'Elemental Convergence', interval: 0.72, groups: [{ enemy: 'iceGoblin', count: 8 }, { enemy: 'waterElemental', count: 8 }, { enemy: 'fireElemental', count: 8 }] },
            { type: 'Storm & Void', interval: 0.72, groups: [{ enemy: 'windHarpy', count: 10 }, { enemy: 'electricElemental', count: 8 }, { enemy: 'voidKnight', count: 5 }] },
            { type: 'Double Boss Trial', interval: 0.85, groups: [{ enemy: 'voidBeast', count: 4 }, { enemy: 'bossFrostMonarch', count: 1 }, { enemy: 'bossMagmaColossus', count: 1 }] }
          ],
          introDialogue: [
            { speaker: 'Sage Ignis', role: 'Archmage of Aetheria', portrait: 'sage', text: 'You unlocked the hidden Astral Sanctum! Here, ancient echoes of Frost and Magma awaken together!' }
          ]
        }
      ]
    }
  ],

  PROLOGUE_DIALOGUE: [
    { speaker: 'Narrator', role: 'Chronicles of Aetheria', portrait: 'sage', scene: 'harmony',
      text: 'Long ago, the realm of Aetheria thrived in harmony beneath five sacred Elemental Cores: Ice, Water, Fire, Wind, and Lightning.' },
    { speaker: 'Narrator', role: 'Chronicles of Aetheria', portrait: 'malekith', scene: 'corruption',
      text: 'Until the dark sorcerer Malekith unearthed the forbidden Void Essence—twisting beasts, knights, and spirits into an unstoppable legion.' },
    { speaker: 'Lyra', role: 'Royal Strategist', portrait: 'lyra', scene: 'artifact',
      text: 'The border kingdoms are falling! Yet deep within the royal vault, you awakened the ancient Primal Launcher.' },
    { speaker: 'Commander', role: 'Primal Wielder', portrait: 'commander', scene: 'artifact',
      text: 'With the Primal Launcher and Aetheria’s bravest troops, we will combine the five elements, shatter Malekith’s forces, and restore balance!' }
  ],

  CHALLENGES: [
    {
      id: 'perfect_defense',
      name: 'Perfect Bastion',
      badge: 'PERFECT DEFENSE',
      desc: 'Hold the Citadel Gate without losing a single Kingdom HP! Instant defeat if any enemy reaches the gate.',
      rulesText: 'Rule: 1 Kingdom HP • Dual Spawn • Bonus Starting Gold (280g)',
      stageRef: '1-3',
      overrides: { lives: 1, startGold: 280 }
    },
    {
      id: 'limited_troops',
      name: 'Lone Commander',
      badge: 'LIMITED TROOPS',
      desc: 'Defend Ashen Canyon with at most 3 troops placed at a time. Rely heavily on your Primal Launcher & merges!',
      rulesText: 'Rule: Max 3 Active Troops • High Launcher Mastery Recommended',
      stageRef: '3-1',
      overrides: { maxTroops: 3, startGold: 360 }
    },
    {
      id: 'time_attack',
      name: 'Blitzkrieg Trial',
      badge: 'TIME ATTACK',
      desc: 'Defeat the Glacial Pass invasion within 150 seconds! Call waves early and melt chains quickly.',
      rulesText: 'Rule: 150s Time Limit • Fast Wave Bonus',
      stageRef: '2-1',
      overrides: { timeLimit: 150, startGold: 320 }
    },
    {
      id: 'elite_swarm',
      name: 'Void Gauntlet',
      badge: 'ELITE CHALLENGE',
      desc: 'Survive an all-elite Void & Armored assault on Thunder Bastion with 3 lanes!',
      rulesText: 'Rule: Elite Enemies Only • +40% Enemy HP',
      stageRef: '4-2',
      overrides: {
        hpMult: 1.4,
        startGold: 480,
        customWaves: [
          { type: 'Armored Vanguard', interval: 0.8, groups: [{ enemy: 'orc', count: 8 }, { enemy: 'flameKnight', count: 5 }] },
          { type: 'Storm & Frost', interval: 0.78, groups: [{ enemy: 'iceGolem', count: 5 }, { enemy: 'thunderKnight', count: 7 }] },
          { type: 'Void Surge', interval: 0.75, groups: [{ enemy: 'corruptedElemental', count: 10 }, { enemy: 'voidKnight', count: 6 }] },
          { type: 'Abyssal Elite', interval: 0.72, groups: [{ enemy: 'voidKnight', count: 6 }, { enemy: 'voidBeast', count: 5 }, { enemy: 'lavaBeast', count: 3 }] }
        ]
      }
    },
    {
      id: 'boss_rush',
      name: 'Sovereign Boss Rush',
      badge: 'BOSS RUSH',
      desc: 'Face all four Chapter Bosses followed by Malekith in one relentless gauntlet!',
      rulesText: 'Rule: 5 Consecutive Boss Waves • 650 Starting Gold',
      stageRef: '5-3',
      overrides: {
        startGold: 650,
        lives: 25,
        customWaves: [
          { type: 'Boss 1: Iron Warlord', interval: 1.0, groups: [{ enemy: 'orc', count: 3 }, { enemy: 'bossWarlord', count: 1 }] },
          { type: 'Boss 2: Frost Monarch', interval: 1.0, groups: [{ enemy: 'frostWolf', count: 4 }, { enemy: 'bossFrostMonarch', count: 1 }] },
          { type: 'Boss 3: Magma Colossus', interval: 1.0, groups: [{ enemy: 'fireOrc', count: 4 }, { enemy: 'bossMagmaColossus', count: 1 }] },
          { type: 'Boss 4: Tempest Archon', interval: 1.0, groups: [{ enemy: 'windHarpy', count: 5 }, { enemy: 'bossTempestArchon', count: 1 }] },
          { type: 'Final Boss: Malekith', interval: 1.0, groups: [{ enemy: 'voidKnight', count: 3 }, { enemy: 'malekith', count: 1 }] }
        ]
      }
    }
  ],

  ACHIEVEMENTS: [
    // Achiever
    { id: 'first_blood', title: 'First Victory', bartle: 'achiever', desc: 'Complete your first Campaign stage.', reward: 20 },
    { id: 'first_merge', title: 'Alchemical Fusion', bartle: 'achiever', desc: 'Merge two identical troops to evolve a unit.', reward: 20 },
    { id: 'max_troop', title: 'Arcane Apex', bartle: 'achiever', desc: 'Evolve any troop all the way to Level 4.', reward: 40 },
    { id: 'star_collector', title: 'Starlight General', bartle: 'achiever', desc: 'Earn at least 15 total Campaign Stars.', reward: 50 },
    { id: 'forge_master', title: 'Primal Artisan', bartle: 'achiever', desc: 'Upgrade the Primal Launcher 5 times in a single battle.', reward: 35 },
    // Explorer
    { id: 'reaction_freeze', title: 'Glacial Lock', bartle: 'explorer', desc: 'Discover the Freeze reaction (Ice + Water).', reward: 20 },
    { id: 'reaction_melt', title: 'Thermal Shock', bartle: 'explorer', desc: 'Discover the Melt reaction (Ice + Fire).', reward: 20 },
    { id: 'reaction_swirl', title: 'Tempest Spread', bartle: 'explorer', desc: 'Discover the Swirl reaction (Wind + Element).', reward: 20 },
    { id: 'reaction_overload', title: 'Chain Detonation', bartle: 'explorer', desc: 'Discover the Overload reaction (Fire + Lightning).', reward: 20 },
    { id: 'reaction_electro', title: 'Storm Conduit', bartle: 'explorer', desc: 'Discover the Electro-Charged reaction (Water + Lightning).', reward: 20 },
    { id: 'all_reactions', title: 'Master of Five Cores', bartle: 'explorer', desc: 'Discover all 5 Elemental Reactions.', reward: 60 },
    { id: 'secret_sanctum', title: 'Hidden Seeker', bartle: 'explorer', desc: 'Unlock the Secret Astral Sanctum chapter.', reward: 50 },
    // Socializer
    { id: 'prologue_reader', title: 'Lore Keeper', bartle: 'socializer', desc: 'Watch or complete the Aetheria Prologue story.', reward: 15 },
    { id: 'share_commander', title: 'Herald of Victory', bartle: 'socializer', desc: 'Copy a Battle Share Report to share your troop build.', reward: 25 },
    { id: 'squad_synergy', title: 'Combined Arms', bartle: 'socializer', desc: 'Field 4 or more different troop types simultaneously.', reward: 30 },
    // Killer
    { id: 'slay_100', title: 'Vanguard Slayer', bartle: 'killer', desc: 'Defeat 100 total enemies across all modes.', reward: 25 },
    { id: 'endless_wave_10', title: 'Endless Survivor', bartle: 'killer', desc: 'Reach Wave 10 in Endless Mode.', reward: 50 },
    { id: 'challenge_one', title: 'Trial Conqueror', bartle: 'killer', desc: 'Clear any Killer Trial in Challenge Mode.', reward: 45 },
    { id: 'slay_malekith', title: 'Savior of Aetheria', bartle: 'killer', desc: 'Defeat Malekith, The Void Sovereign, in Chapter 5.', reward: 100 }
  ],

  LORE_ENTRIES: [
    { title: 'The Five Elemental Cores', text: 'Ice, Water, Fire, Wind, and Lightning form Aetheria’s natural ley-lines. When balanced, crops flourish and storms stay gentle.' },
    { title: 'Malekith & Void Essence', text: 'Once an ambitious scholar of the Astral Spire, Malekith tapped into Void Essence beneath the earth, corrupting his soul and raising an army.' },
    { title: 'The Primal Launcher', text: 'Forged by the First Commanders, this relic channels raw elemental orbs and resonates with nearby guardian troops.' },
    { title: 'Commander’s Oath', text: 'No single tower nor element stands alone—victory belongs to those who weave Troop placement, Merging, and Zuma reactions together.' }
  ]
};
