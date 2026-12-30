/* ==========================================================================
   EE WARRIOR — Isolated Profile Save Manager (Big Back & Minion 160cm)
   ========================================================================== */

window.EE_STORE = (function () {
  const PREFIX = 'ee_warrior_v1_';
  let activeProfileId = null;
  let state = null;

  function createDefaultState(profileId) {
    return {
      profileId: profileId,
      season: 1,
      battle: 1,
      eraIndex: 0,
      maxUnlockedSeason: 1,
      highestEraCleared: -1,
      coins: 100,
      gems: 100,
      tickets: 1,
      labPotions: 2,
      caffeineProdLevel: 1,
      baseHpLevel: 1,
      unlockedTiers: [1],
      cards: {},             // { cardId: level }
      unlockedSkills: ['ctrl_z_freeze'],
      equippedSkills: ['ctrl_z_freeze', null, null],
      runes: {},             // { runeId: level }
      dailyKills: 0,
      dailyQuestGoal: 12,
      dailyQuestTier: 1,
      totalKills: 0,
      totalWins: 0,
      musicVol: 0.45,
      sfxVol: 0.75,
      muted: false
    };
  }

  function loadProfile(profileId) {
    try {
      const raw = localStorage.getItem(PREFIX + profileId);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Object.assign(createDefaultState(profileId), parsed);
      }
    } catch (e) {
      console.warn('[EE_STORE] Failed to load profile:', profileId, e);
    }
    return createDefaultState(profileId);
  }

  function peekProfile(profileId) {
    return loadProfile(profileId);
  }

  function selectProfile(profileId) {
    activeProfileId = profileId;
    state = loadProfile(profileId);
    save();
    return state;
  }

  function save() {
    if (!activeProfileId || !state) return;
    try {
      localStorage.setItem(PREFIX + activeProfileId, JSON.stringify(state));
    } catch (e) {
      console.warn('[EE_STORE] Failed to save profile:', e);
    }
  }

  function resetCurrentProfile() {
    if (!activeProfileId) return null;
    state = createDefaultState(activeProfileId);
    save();
    return state;
  }

  function get() {
    return state;
  }

  function getActiveProfileMeta() {
    return EE_DATA.PROFILES.find(p => p.id === activeProfileId) || EE_DATA.PROFILES[0];
  }

  function getCurrentEra() {
    const idx = Math.max(0, Math.min(EE_DATA.ERAS.length - 1, state.eraIndex));
    return EE_DATA.ERAS[idx];
  }

  function getSeasonScale() {
    return Math.pow(2.5, Math.max(0, state.season - 1));
  }

  function getMultipliers() {
    let atk = 1, hp = 1, baseHp = 1, coins = 1, caffeine = 1, crit = 0.05;
    if (!state) return { atk, hp, baseHp, coins, caffeine, crit };

    // Cards
    for (const card of EE_DATA.CARDS) {
      const lv = state.cards[card.id] || 0;
      if (lv <= 0) continue;
      const bonus = card.perLevel * lv;
      if (card.stat === 'atk') atk += bonus;
      else if (card.stat === 'hp') hp += bonus;
      else if (card.stat === 'baseHp') baseHp += bonus;
      else if (card.stat === 'coins') coins += bonus;
      else if (card.stat === 'all') { atk += bonus; hp += bonus; baseHp += bonus; coins += bonus * 0.5; }
    }

    // Bio-Tree Runes
    for (const rune of EE_DATA.RUNES) {
      const lv = state.runes[rune.id] || 0;
      if (lv <= 0) continue;
      const bonus = rune.perLevel * lv;
      if (rune.stat === 'atk') atk += bonus;
      else if (rune.stat === 'hp') { hp += bonus; baseHp += bonus; }
      else if (rune.stat === 'caffeine') caffeine += bonus;
      else if (rune.stat === 'coins') coins += bonus;
      else if (rune.stat === 'crit') crit += bonus;
    }

    // Passive Skill: Peer-Review Shield
    if (state.equippedSkills.includes('peer_shield')) {
      baseHp += 0.25;
      hp += 0.15;
    }

    return { atk, hp, baseHp, coins, caffeine, crit: Math.min(0.65, crit) };
  }

  function getCaffeineRate() {
    const m = getMultipliers();
    return (0.95 + (state.caffeineProdLevel - 1) * 0.24) * m.caffeine;
  }

  function getCaffeineUpgradeCost() {
    const eraScale = Math.pow(1.9, state.eraIndex) * getSeasonScale();
    return Math.round((15 + (state.caffeineProdLevel - 1) * 14 * Math.pow(1.18, state.caffeineProdLevel - 1)) * eraScale);
  }

  function getBaseHpValue() {
    const era = getCurrentEra();
    const m = getMultipliers();
    return Math.round((era.playerBaseHp + (state.baseHpLevel - 1) * era.playerBaseHp * 0.22) * getSeasonScale() * m.baseHp);
  }

  function getBaseHpUpgradeCost() {
    const eraScale = Math.pow(1.9, state.eraIndex) * getSeasonScale();
    return Math.round((20 + (state.baseHpLevel - 1) * 18 * Math.pow(1.16, state.baseHpLevel - 1)) * eraScale);
  }

  function getEvolveCost() {
    return Math.round(getCurrentEra().evolveCost * getSeasonScale());
  }

  function isTabUnlocked(tabId) {
    if (!state) return false;
    if (tabId === 'world' || tabId === 'upgrade') return true;
    if (tabId === 'cards') return state.totalWins >= 1 || state.eraIndex >= 1 || state.season > 1 || Object.keys(state.cards).length > 0;
    if (tabId === 'skills') return state.eraIndex >= 1 || state.season > 1 || state.totalWins >= 2;
    if (tabId === 'biotree') return state.eraIndex >= 2 || state.season > 1 || state.totalWins >= 3;
    return false;
  }

  function performEvolve() {
    const cost = getEvolveCost();
    if (state.coins < cost) return { ok: false, reason: 'Not enough Study Coins!' };

    const isLastEra = state.eraIndex >= EE_DATA.ERAS.length - 1;
    if (isLastEra) {
      state.season += 1;
      state.maxUnlockedSeason = Math.max(state.maxUnlockedSeason, state.season);
      state.eraIndex = 0;
      state.battle = 1;
    } else {
      state.eraIndex += 1;
      state.battle = state.eraIndex + 1;
    }

    // Authentic Slime Warrior reset rule (with Anti-Soft-Lock floor: starts at 25 coins so player can immediately grab Lv2!)
    state.coins = Math.round(25 * Math.pow(1.6, state.eraIndex) * getSeasonScale());
    state.caffeineProdLevel = 1;
    state.baseHpLevel = 1;
    state.unlockedTiers = [1];
    save();
    return { ok: true, newSeason: isLastEra };
  }

  function pullGacha(count) {
    const gemCost = count === 10 ? 900 : 100;
    if (state.gems < gemCost) return { ok: false, reason: 'Not enough Red Grade Gems!' };
    state.gems -= gemCost;

    const results = [];
    const weights = EE_DATA.RARITY_META;
    const totalW = weights.common.weight + weights.rare.weight + weights.epic.weight + weights.legendary.weight;

    for (let i = 0; i < count; i++) {
      let r = Math.random() * totalW;
      let rarity = 'common';
      for (const key of ['common', 'rare', 'epic', 'legendary']) {
        r -= weights[key].weight;
        if (r <= 0) { rarity = key; break; }
      }
      // Guarantee at least Rare on 10th pull of a 10x!
      if (count === 10 && i === 9 && rarity === 'common') rarity = 'rare';
      const pool = EE_DATA.CARDS.filter(c => c.rarity === rarity);
      const card = pool[Math.floor(Math.random() * pool.length)];
      state.cards[card.id] = (state.cards[card.id] || 0) + 1;
      results.push({ card, newLevel: state.cards[card.id] });
    }
    save();
    return { ok: true, results };
  }

  return {
    peekProfile, selectProfile, save, resetCurrentProfile, get,
    getActiveProfileMeta, getCurrentEra, getSeasonScale, getMultipliers,
    getCaffeineRate, getCaffeineUpgradeCost, getBaseHpValue, getBaseHpUpgradeCost,
    getEvolveCost, isTabUnlocked, performEvolve, pullGacha
  };
})();
