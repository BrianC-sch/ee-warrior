/* ==========================================================================
   EE WARRIOR — Complete Game Database (IB Biology Extended Essay Edition)
   1:1 gameplay, economy, and progression parity with Slime Warrior: Age of War
   ========================================================================== */

window.EE_DATA = (function () {
  const PROFILES = [
    {
      id: 'big_back',
      name: 'Big Back',
      tagline: 'Ice Cream, Hotpot & Snacks',
      badge: 'ATE YOUR SNACKS',
      avatar: 'assets/hero_avatar_bigback.png',
      accent: '#38BDF8'
    },
    {
      id: 'minion_160cm',
      name: 'Minion (160cm)',
      tagline: '160cm of Pure Biology Fury',
      badge: '160 CM',
      avatar: 'assets/hero_avatar_minion.png',
      accent: '#2DD4BF'
    }
  ];

  // 6 IB Biology Extended Essay Eras (exact 3-tier archetype & cost progression)
  const ERAS = [
    {
      index: 0,
      id: 'draft0',
      name: 'Draft 0: Brainstorm Age',
      shortName: 'Brainstorm Age',
      badgeIcon: '✏️',
      bg: 'assets/bg_battle_notebook.png',
      tintOverlay: 'rgba(255, 240, 190, 0.04)',
      heroAura: '#38BDF8',
      evolveCost: 220,
      enemyBaseHp: 300,
      playerBaseHp: 300,
      coinRewardBase: 14,
      victoryCoins: 65,
      victoryGems: 25,
      units: [
        {
          tier: 1, id: 'pencil_jabber', name: 'Pencil Jabber', role: 'Melee Frontline',
          cost: 3, unlockCost: 0, hp: 58, atk: 14, range: 44, atkSpeed: 1.05, speed: 68,
          sprite: 'assets/hero_t1_pencil.png', scale: 1.0, projColor: null, aoe: 0
        },
        {
          tier: 2, id: 'highlighter_slinger', name: 'Highlighter Slinger', role: 'Ranged DPS',
          cost: 5, unlockCost: 55, hp: 40, atk: 20, range: 155, atkSpeed: 1.25, speed: 62,
          sprite: 'assets/hero_t2_ranged.png', scale: 1.0, projColor: '#FACC15', projShape: 'dart', aoe: 0
        },
        {
          tier: 3, id: 'textbook_tank', name: 'Campbell Textbook Tank', role: 'Heavy Siege',
          cost: 7, unlockCost: 130, hp: 165, atk: 32, range: 54, atkSpeed: 1.55, speed: 46,
          sprite: 'assets/hero_t3_heavy.png', scale: 1.18, projColor: null, aoe: 36
        }
      ],
      enemies: [
        { tier: 1, name: 'Blank EE Sheet', hp: 38, atk: 8, range: 42, atkSpeed: 1.2, speed: 56, sprite: 'assets/enemy_ee_sheet.png', scale: 0.96, coin: 12 },
        { tier: 2, name: 'Paper-Plane EE', hp: 32, atk: 12, range: 145, atkSpeed: 1.45, speed: 60, sprite: 'assets/enemy_ee_ranged.png', scale: 0.94, projColor: '#EF4444', coin: 18 },
        { tier: 3, name: 'Crumpled Draft Golem', hp: 155, atk: 22, range: 52, atkSpeed: 1.7, speed: 40, sprite: 'assets/enemy_ee_boss.png', scale: 1.28, coin: 48, isBoss: true }
      ],
      waves: [
        { t: 2.0, tier: 1, count: 1, gap: 0 },
        { t: 8.0, tier: 1, count: 2, gap: 1.4 },
        { t: 15.0, tier: 2, count: 1, gap: 0 },
        { t: 20.0, tier: 1, count: 2, gap: 1.1 },
        { t: 26.0, tier: 2, count: 2, gap: 1.2 },
        { t: 34.0, tier: 3, count: 1, gap: 0, bossAnnounce: 'CRUMPLED DRAFT EE GOLEM!' },
        { t: 42.0, tier: 1, count: 3, gap: 1.0 }
      ]
    },
    {
      index: 1,
      id: 'wetlab',
      name: 'Wet Lab & Petri Age',
      shortName: 'Wet Lab Age',
      badgeIcon: '🧪',
      bg: 'assets/bg_battle_notebook.png',
      tintOverlay: 'rgba(34, 197, 94, 0.12)',
      heroAura: '#22C55E',
      evolveCost: 650,
      enemyBaseHp: 750,
      playerBaseHp: 700,
      coinRewardBase: 32,
      victoryCoins: 160,
      victoryGems: 35,
      units: [
        {
          tier: 1, id: 'pipette_fencer', name: 'Pipette Fencer', role: 'Melee Frontline',
          cost: 5, unlockCost: 0, hp: 125, atk: 30, range: 46, atkSpeed: 1.0, speed: 70,
          sprite: 'assets/hero_t1_pencil.png', scale: 1.02, projColor: null, aoe: 0
        },
        {
          tier: 2, id: 'agar_frisbee', name: 'Agar Plate Frisbee', role: 'Ranged DPS',
          cost: 8, unlockCost: 160, hp: 86, atk: 44, range: 165, atkSpeed: 1.2, speed: 64,
          sprite: 'assets/hero_t2_ranged.png', scale: 1.02, projColor: '#4ADE80', projShape: 'orb', aoe: 0
        },
        {
          tier: 3, id: 'microscope_walker', name: 'Microscope Walker', role: 'Heavy Siege',
          cost: 12, unlockCost: 380, hp: 360, atk: 72, range: 64, atkSpeed: 1.5, speed: 48,
          sprite: 'assets/hero_t3_heavy.png', scale: 1.22, projColor: '#22C55E', projShape: 'beam', aoe: 44
        }
      ],
      enemies: [
        { tier: 1, name: 'Unformatted Lab EE', hp: 84, atk: 18, range: 42, atkSpeed: 1.15, speed: 58, sprite: 'assets/enemy_ee_sheet.png', scale: 0.98, coin: 28 },
        { tier: 2, name: 'Spilled-Agar EE', hp: 70, atk: 27, range: 150, atkSpeed: 1.4, speed: 62, sprite: 'assets/enemy_ee_ranged.png', scale: 0.96, projColor: '#22C55E', coin: 40 },
        { tier: 3, name: 'Contaminated Culture EE', hp: 350, atk: 50, range: 54, atkSpeed: 1.65, speed: 42, sprite: 'assets/enemy_ee_boss.png', scale: 1.32, coin: 115, isBoss: true }
      ],
      waves: [
        { t: 2.0, tier: 1, count: 1, gap: 0 },
        { t: 7.5, tier: 1, count: 2, gap: 1.3 },
        { t: 14.0, tier: 2, count: 2, gap: 1.2 },
        { t: 21.0, tier: 1, count: 3, gap: 1.0 },
        { t: 28.0, tier: 2, count: 2, gap: 1.1 },
        { t: 35.0, tier: 3, count: 1, gap: 0, bossAnnounce: 'CONTAMINATED CULTURE EE!' },
        { t: 44.0, tier: 1, count: 3, gap: 0.9 }
      ]
    },
    {
      index: 2,
      id: 'citation',
      name: 'Citation & Library Age',
      shortName: 'Citation Age',
      badgeIcon: '📚',
      bg: 'assets/bg_battle_notebook.png',
      tintOverlay: 'rgba(245, 158, 11, 0.06)',
      heroAura: '#F59E0B',
      evolveCost: 1800,
      enemyBaseHp: 1800,
      playerBaseHp: 1650,
      coinRewardBase: 72,
      victoryCoins: 380,
      victoryGems: 50,
      units: [
        {
          tier: 1, id: 'apa_shield', name: 'APA Shieldmaiden', role: 'Melee Frontline',
          cost: 7, unlockCost: 0, hp: 280, atk: 68, range: 46, atkSpeed: 0.98, speed: 72,
          sprite: 'assets/hero_t1_pencil.png', scale: 1.04, projColor: null, aoe: 0
        },
        {
          tier: 2, id: 'bibtex_bow', name: 'BibTeX Crossbow', role: 'Ranged DPS',
          cost: 11, unlockCost: 420, hp: 195, atk: 102, range: 175, atkSpeed: 1.15, speed: 65,
          sprite: 'assets/hero_t2_ranged.png', scale: 1.04, projColor: '#F59E0B', projShape: 'dart', aoe: 0
        },
        {
          tier: 3, id: 'book_chariot', name: 'Book-Cart Chariot', role: 'Heavy Siege',
          cost: 16, unlockCost: 980, hp: 820, atk: 168, range: 70, atkSpeed: 1.45, speed: 50,
          sprite: 'assets/hero_t3_heavy.png', scale: 1.24, projColor: '#FBBF24', projShape: 'orb', aoe: 52
        }
      ],
      enemies: [
        { tier: 1, name: 'Uncited Claim EE', hp: 190, atk: 42, range: 44, atkSpeed: 1.15, speed: 60, sprite: 'assets/enemy_ee_sheet.png', scale: 1.0, coin: 65 },
        { tier: 2, name: 'Plagiarism-Flag EE', hp: 155, atk: 62, range: 155, atkSpeed: 1.35, speed: 64, sprite: 'assets/enemy_ee_ranged.png', scale: 0.98, projColor: '#F97316', coin: 95 },
        { tier: 3, name: '4,000-Word Sentinel EE', hp: 820, atk: 115, range: 56, atkSpeed: 1.6, speed: 42, sprite: 'assets/enemy_ee_boss.png', scale: 1.34, coin: 270, isBoss: true }
      ],
      waves: [
        { t: 2.0, tier: 1, count: 1, gap: 0 },
        { t: 7.0, tier: 1, count: 2, gap: 1.2 },
        { t: 13.0, tier: 2, count: 2, gap: 1.1 },
        { t: 20.0, tier: 1, count: 3, gap: 0.9 },
        { t: 27.0, tier: 2, count: 3, gap: 1.0 },
        { t: 35.0, tier: 3, count: 1, gap: 0, bossAnnounce: '4,000-WORD SENTINEL EE!' },
        { t: 44.0, tier: 1, count: 4, gap: 0.85 }
      ]
    },
    {
      index: 3,
      id: 'stats',
      name: 'Data & T-Test Siege Age',
      shortName: 'T-Test Age',
      badgeIcon: '📊',
      bg: 'assets/bg_battle_notebook.png',
      tintOverlay: 'rgba(20, 184, 166, 0.12)',
      heroAura: '#14B8A6',
      evolveCost: 4800,
      enemyBaseHp: 4500,
      playerBaseHp: 4200,
      coinRewardBase: 165,
      victoryCoins: 920,
      victoryGems: 70,
      units: [
        {
          tier: 1, id: 'errorbar_axe', name: 'Error-Bar Warrior', role: 'Melee Frontline',
          cost: 9, unlockCost: 0, hp: 640, atk: 155, range: 48, atkSpeed: 0.95, speed: 74,
          sprite: 'assets/hero_t1_pencil.png', scale: 1.06, projColor: null, aoe: 0
        },
        {
          tier: 2, id: 'pvalue_sniper', name: 'P-Value Sniper', role: 'Ranged DPS',
          cost: 15, unlockCost: 1100, hp: 440, atk: 240, range: 185, atkSpeed: 1.12, speed: 66,
          sprite: 'assets/hero_t2_ranged.png', scale: 1.06, projColor: '#2DD4BF', projShape: 'beam', aoe: 0
        },
        {
          tier: 3, id: 'chisquare_cannon', name: 'Chi-Square Cannon', role: 'Heavy AoE Siege',
          cost: 21, unlockCost: 2600, hp: 1850, atk: 390, range: 130, atkSpeed: 1.45, speed: 48,
          sprite: 'assets/hero_t3_heavy.png', scale: 1.26, projColor: '#06B6D4', projShape: 'orb', aoe: 64
        }
      ],
      enemies: [
        { tier: 1, name: 'p > 0.05 EE Sheet', hp: 430, atk: 96, range: 44, atkSpeed: 1.12, speed: 62, sprite: 'assets/enemy_ee_sheet.png', scale: 1.02, coin: 150 },
        { tier: 2, name: 'Anomalous Outlier EE', hp: 350, atk: 145, range: 160, atkSpeed: 1.32, speed: 66, sprite: 'assets/enemy_ee_ranged.png', scale: 1.0, projColor: '#EC4899', coin: 215 },
        { tier: 3, name: 'Chi-Square Binder Boss', hp: 1900, atk: 260, range: 58, atkSpeed: 1.55, speed: 44, sprite: 'assets/enemy_ee_boss.png', scale: 1.36, coin: 620, isBoss: true }
      ],
      waves: [
        { t: 2.0, tier: 1, count: 1, gap: 0 },
        { t: 7.0, tier: 1, count: 2, gap: 1.1 },
        { t: 13.0, tier: 2, count: 2, gap: 1.0 },
        { t: 19.5, tier: 1, count: 3, gap: 0.9 },
        { t: 26.5, tier: 2, count: 3, gap: 0.95 },
        { t: 34.0, tier: 3, count: 1, gap: 0, bossAnnounce: 'CHI-SQUARE BINDER BOSS!' },
        { t: 43.0, tier: 1, count: 4, gap: 0.8 }
      ]
    },
    {
      index: 4,
      id: 'crunch',
      name: 'All-Nighter Crunch Age',
      shortName: 'Crunch Age',
      badgeIcon: '☕',
      bg: 'assets/bg_battle_notebook.png',
      tintOverlay: 'rgba(139, 92, 246, 0.10)',
      heroAura: '#A855F7',
      evolveCost: 13500,
      enemyBaseHp: 12000,
      playerBaseHp: 11000,
      coinRewardBase: 410,
      victoryCoins: 2400,
      victoryGems: 95,
      units: [
        {
          tier: 1, id: 'boba_trooper', name: 'Boba-Fuel Trooper', role: 'Melee Frontline',
          cost: 11, unlockCost: 0, hp: 1550, atk: 380, range: 48, atkSpeed: 0.9, speed: 78,
          sprite: 'assets/hero_t1_pencil.png', scale: 1.08, projColor: null, aoe: 0
        },
        {
          tier: 2, id: 'ctrlz_bazooka', name: 'Ctrl+Z Bazooka', role: 'Ranged AoE DPS',
          cost: 18, unlockCost: 3100, hp: 1050, atk: 580, range: 190, atkSpeed: 1.15, speed: 68,
          sprite: 'assets/hero_t2_ranged.png', scale: 1.08, projColor: '#C084FC', projShape: 'orb', aoe: 42
        },
        {
          tier: 3, id: 'chair_tank', name: 'Desk-Chair Tank', role: 'Heavy Siege',
          cost: 26, unlockCost: 7200, hp: 4600, atk: 960, range: 135, atkSpeed: 1.4, speed: 52,
          sprite: 'assets/hero_t3_heavy.png', scale: 1.28, projColor: '#A855F7', projShape: 'orb', aoe: 72
        }
      ],
      enemies: [
        { tier: 1, name: 'Supervisor Revision EE', hp: 1040, atk: 235, range: 44, atkSpeed: 1.1, speed: 64, sprite: 'assets/enemy_ee_sheet.png', scale: 1.04, coin: 380 },
        { tier: 2, name: 'Track-Changes EE', hp: 850, atk: 345, range: 165, atkSpeed: 1.3, speed: 68, sprite: 'assets/enemy_ee_ranged.png', scale: 1.02, projColor: '#EF4444', coin: 540 },
        { tier: 3, name: 'Midnight Deadline Tank', hp: 4800, atk: 620, range: 62, atkSpeed: 1.5, speed: 46, sprite: 'assets/enemy_ee_boss.png', scale: 1.4, coin: 1550, isBoss: true }
      ],
      waves: [
        { t: 2.0, tier: 1, count: 1, gap: 0 },
        { t: 6.5, tier: 1, count: 3, gap: 1.0 },
        { t: 12.5, tier: 2, count: 2, gap: 1.0 },
        { t: 19.0, tier: 1, count: 3, gap: 0.85 },
        { t: 25.5, tier: 2, count: 3, gap: 0.9 },
        { t: 33.0, tier: 3, count: 1, gap: 0, bossAnnounce: 'MIDNIGHT DEADLINE TANK EE!' },
        { t: 42.0, tier: 1, count: 4, gap: 0.75 }
      ]
    },
    {
      index: 5,
      id: 'viva',
      name: 'Final Viva & Grade A Age',
      shortName: 'Grade A Age',
      badgeIcon: '🧬',
      bg: 'assets/bg_battle_notebook.png',
      tintOverlay: 'rgba(56, 189, 248, 0.08)',
      heroAura: '#38BDF8',
      evolveCost: 38000,
      enemyBaseHp: 35000,
      playerBaseHp: 32000,
      coinRewardBase: 1100,
      victoryCoins: 6500,
      victoryGems: 150,
      units: [
        {
          tier: 1, id: 'dna_blade', name: 'DNA Helix-Blade', role: 'Cyber Melee',
          cost: 13, unlockCost: 0, hp: 3900, atk: 960, range: 52, atkSpeed: 0.88, speed: 82,
          sprite: 'assets/hero_t1_pencil.png', scale: 1.1, projColor: null, aoe: 0
        },
        {
          tier: 2, id: 'crispr_raygun', name: 'CRISPR Raygun', role: 'Plasma Ranged',
          cost: 22, unlockCost: 8500, hp: 2650, atk: 1480, range: 200, atkSpeed: 1.08, speed: 70,
          sprite: 'assets/hero_t2_ranged.png', scale: 1.1, projColor: '#38BDF8', projShape: 'beam', aoe: 36
        },
        {
          tier: 3, id: 'dna_ufo_mech', name: 'DNA-UFO Bio-Mech', role: 'Apex AoE Mech',
          cost: 30, unlockCost: 19500, hp: 11800, atk: 2450, range: 155, atkSpeed: 1.35, speed: 54,
          sprite: 'assets/hero_t3_heavy.png', scale: 1.32, projColor: '#38BDF8', projShape: 'beam', aoe: 82
        }
      ],
      enemies: [
        { tier: 1, name: 'Criterion-D Rubric EE', hp: 2650, atk: 580, range: 46, atkSpeed: 1.08, speed: 66, sprite: 'assets/enemy_ee_sheet.png', scale: 1.06, coin: 980 },
        { tier: 2, name: 'Viva Interrogator EE', hp: 2150, atk: 860, range: 170, atkSpeed: 1.25, speed: 70, sprite: 'assets/enemy_ee_ranged.png', scale: 1.04, projColor: '#38BDF8', coin: 1400 },
        { tier: 3, name: 'Final Biology EE Leviathan', hp: 12500, atk: 1550, range: 64, atkSpeed: 1.48, speed: 48, sprite: 'assets/enemy_ee_boss.png', scale: 1.44, coin: 4200, isBoss: true }
      ],
      waves: [
        { t: 2.0, tier: 1, count: 1, gap: 0 },
        { t: 6.5, tier: 1, count: 3, gap: 0.95 },
        { t: 12.0, tier: 2, count: 3, gap: 0.95 },
        { t: 18.5, tier: 1, count: 4, gap: 0.8 },
        { t: 25.0, tier: 2, count: 3, gap: 0.85 },
        { t: 32.0, tier: 3, count: 1, gap: 0, bossAnnounce: 'FINAL BIOLOGY EE LEVIATHAN!' },
        { t: 41.0, tier: 2, count: 3, gap: 0.8 },
        { t: 48.0, tier: 3, count: 1, gap: 0, bossAnnounce: 'EXAMINER SECOND PASS!' }
      ]
    }
  ];

  // 12 Biology EE Gacha Cards (4 Color-Coded Rarities matching gplay_screen_03.png)
  const CARDS = [
    { id: 'flashcards', name: 'Anki Flashcards', rarity: 'common', icon: '🗂️', stat: 'atk', perLevel: 0.12, desc: '+12% Unit ATK per Lv' },
    { id: 'petri_dish', name: 'Sterile Petri Dish', rarity: 'common', icon: '🧫', stat: 'hp', perLevel: 0.12, desc: '+12% Unit HP per Lv' },
    { id: 'pencil_lead', name: '0.5mm HB Lead', rarity: 'common', icon: '✏️', stat: 'coins', perLevel: 0.10, desc: '+10% Study Coins per Lv' },

    { id: 'mitosis_chart', name: 'Mitosis Poster', rarity: 'rare', icon: '🔬', stat: 'atk', perLevel: 0.24, desc: '+24% Unit ATK per Lv' },
    { id: 'lab_goggles', name: 'Safety Goggles', rarity: 'rare', icon: '🥽', stat: 'hp', perLevel: 0.24, desc: '+24% Unit HP per Lv' },
    { id: 'boba_tea', name: 'Brown Sugar Boba', rarity: 'rare', icon: '🧋', stat: 'baseHp', perLevel: 0.25, desc: '+25% Base HP per Lv' },

    { id: 'spss_guide', name: 'SPSS Stats Bible', rarity: 'epic', icon: '📈', stat: 'atk', perLevel: 0.45, desc: '+45% Unit ATK per Lv' },
    { id: 'pcr_machine', name: 'PCR Thermocycler', rarity: 'epic', icon: '🧬', stat: 'hp', perLevel: 0.45, desc: '+45% Unit HP per Lv' },
    { id: 'apa_handbook', name: 'APA 7th Handbook', rarity: 'epic', icon: '📖', stat: 'coins', perLevel: 0.35, desc: '+35% Study Coins per Lv' },

    { id: 'gold_scope', name: 'Golden Microscope', rarity: 'legendary', icon: '🏆', stat: 'atk', perLevel: 0.90, desc: '+90% Unit ATK per Lv' },
    { id: 'grade_a', name: 'Predicted Grade A', rarity: 'legendary', icon: '🌟', stat: 'hp', perLevel: 0.90, desc: '+90% Unit HP per Lv' },
    { id: 'supervisor', name: "Supervisor's Praise", rarity: 'legendary', icon: '👑', stat: 'all', perLevel: 0.55, desc: '+55% ALL Combat Stats per Lv' }
  ];

  const RARITY_META = {
    common:    { label: 'COMMON',    color: '#94A3B8', weight: 55 },
    rare:      { label: 'RARE',      color: '#38BDF8', weight: 28 },
    epic:      { label: 'EPIC',      color: '#A855F7', weight: 13 },
    legendary: { label: 'LEGENDARY', color: '#F59E0B', weight: 4 }
  };

  // 6 Biology EE Skills (3-Slot Battle Loadout Bar)
  const SKILLS = [
    { id: 'ctrl_z_freeze', name: 'Ctrl+Z Freeze', icon: '❄️', type: 'active', cooldown: 14, unlockGems: 0, desc: 'Freezes all EE Papers for 4s & deals frost damage.' },
    { id: 'red_pen_meteor', name: 'Red-Pen Meteor', icon: '☄️', type: 'active', cooldown: 16, unlockGems: 80, desc: 'Rains AoE red-ink strikethroughs across the frontline.' },
    { id: 'caffeine_rush', name: 'Caffeine Rush', icon: '⚡', type: 'active', cooldown: 18, unlockGems: 100, desc: 'Instant +18 Caffeine & +45% attack speed for 6s.' },
    { id: 'peer_shield', name: 'Peer-Review Shield', icon: '🛡️', type: 'passive', cooldown: 0, unlockGems: 90, desc: 'Passive: +25% Base HP & +15% Unit HP in battle.' },
    { id: 'study_surge', name: 'Study Group Surge', icon: '👯', type: 'active', cooldown: 20, unlockGems: 140, desc: 'Instantly summons 3 bonus warriors onto the lane.' },
    { id: 'shredder_wave', name: 'Paper Shredder', icon: '🌪️', type: 'active', cooldown: 15, unlockGems: 160, desc: 'Blasts all EE Papers backward with heavy shred damage.' }
  ];

  // 5 Bio-Tree Runes (Permanent Lab Potion Upgrades)
  const RUNES = [
    { id: 'mitochondria', name: 'Mitochondria ATK', icon: '🔥', stat: 'atk', maxLv: 10, baseCost: 2, perLevel: 0.15, desc: '+15% Unit ATK per level (Powerhouse of the Cell!)' },
    { id: 'cell_wall', name: 'Cell Wall Armor', icon: '🧱', stat: 'hp', maxLv: 10, baseCost: 2, perLevel: 0.15, desc: '+15% Unit & Base HP per level' },
    { id: 'enzyme', name: 'Enzyme Catalyst', icon: '☕', stat: 'caffeine', maxLv: 10, baseCost: 3, perLevel: 0.10, desc: '+10% Caffeine Regen speed per level' },
    { id: 'ribosome', name: 'Ribosome Yield', icon: '🪙', stat: 'coins', maxLv: 10, baseCost: 3, perLevel: 0.12, desc: '+12% Study Coins earned per level' },
    { id: 'mitosis', name: 'Mitosis Crit', icon: '💥', stat: 'crit', maxLv: 10, baseCost: 4, perLevel: 0.05, desc: '+5% Critical Hit chance (2x DMG) per level' }
  ];

  // 3 Dungeons (Lab Pass Tickets)
  const DUNGEONS = [
    { id: 'draft_rush', name: 'Draft Rush', icon: '📄', ticketCost: 1, rewardGems: 150, rewardPotions: 3, desc: 'Survive a rapid swarm of Blank EE Sheets for Red Grade Gems!' },
    { id: 'boss_viva', name: 'Boss Viva Voce', icon: '👹', ticketCost: 1, rewardGems: 120, rewardPotions: 6, desc: 'Defeat dual Biology EE Bosses to farm Bio-Tree Lab Potions!' },
    { id: 'citation_swarm', name: 'Citation Blitz', icon: '📚', ticketCost: 1, rewardGems: 220, rewardPotions: 4, desc: 'High-speed mixed EE onslaught for massive Gem payouts!' }
  ];

  return { PROFILES, ERAS, CARDS, RARITY_META, SKILLS, RUNES, DUNGEONS };
})();
