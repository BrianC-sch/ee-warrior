/* ==========================================================================
   EE WARRIOR — Complete UI Shell & Screen Controller
   ========================================================================== */

window.EE_UI = (function () {
  let currentTab = 'world';
  let upgradeSubTab = 'upgrade';
  let lastBattleResult = null;
  let lastBattleOpts = { mode: 'campaign' };
  let x2Claimed = false;
  let toastTimer = null;

  const $ = id => document.getElementById(id);

  function init() {
    EE_BATTLE.init($('battle-canvas'), {
      onHudUpdate: updateBattleHud,
      onBattleEnd: onBattleEnd
    });

    bindGlobalEvents();
    renderProfileSelect();
    showScreen('profile', false);
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function transition(fn) {
    const fader = $('screen-fader');
    fader.classList.add('visible');
    setTimeout(() => {
      fn();
      setTimeout(() => fader.classList.remove('visible'), 60);
    }, 220);
  }

  function showScreen(name, useFade) {
    const apply = () => {
      document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
      $('screen-' + name).classList.add('active');
    };
    if (useFade) transition(apply);
    else apply();
  }

  /* ==================== PROFILE SELECT GATE ==================== */
  function renderProfileSelect() {
    const wrap = $('profile-cards');
    wrap.innerHTML = '';
    for (const p of EE_DATA.PROFILES) {
      const saved = EE_STORE.peekProfile(p.id);
      const era = EE_DATA.ERAS[saved.eraIndex] || EE_DATA.ERAS[0];
      const card = document.createElement('div');
      card.className = 'profile-card';
      card.dataset.profileId = p.id;
      card.innerHTML = `
        <div class="profile-badge">${p.badge}</div>
        <img class="profile-avatar" src="${p.avatar}" alt="${p.name}" />
        <div class="profile-name outline-text">${p.name}</div>
        <div class="profile-tagline">${p.tagline}</div>
        <div class="profile-meta">
          S${saved.season} • Battle ${saved.battle}<br/>
          ${era.badgeIcon} ${era.shortName}<br/>
          💎 ${saved.gems} &nbsp;|&nbsp; 🪙 ${saved.coins}
        </div>
        <div class="profile-play-pill outline-text">PLAY</div>
      `;
      card.onclick = () => {
        EE_AUDIO.ensure();
        EE_AUDIO.playClick();
        EE_STORE.selectProfile(p.id);
        EE_AUDIO.syncVolumes();
        currentTab = 'world';
        transition(() => {
          showScreen('hub', false);
          refreshAllHub();
        });
      };
      wrap.appendChild(card);
    }
  }

  /* ==================== HUB REFRESH ==================== */
  function refreshAllHub() {
    const st = EE_STORE.get();
    if (!st) return;
    const meta = EE_STORE.getActiveProfileMeta();
    const era = EE_STORE.getCurrentEra();

    // Top HUD
    $('hud-profile-img').src = meta.avatar;
    $('hud-profile-name').textContent = meta.name;
    $('hud-tickets').textContent = st.tickets;
    $('hud-gems').textContent = st.gems;
    $('hud-coins').textContent = EE_BATTLE.formatCompact(st.coins);

    // World Lobby
    $('stage-scroll-title').textContent = `SEASON ${st.season}: BATTLE ${st.battle}`;
    $('stage-scroll-sub').textContent = `${era.badgeIcon} ${era.name}`;
    $('era-crest-icon').textContent = era.badgeIcon;
    $('era-crest-tag').textContent = era.shortName.toUpperCase();
    $('btn-season-prev').disabled = st.season <= 1;
    $('btn-season-next').disabled = st.season >= st.maxUnlockedSeason;

    // Daily Quest
    const qPill = $('lobby-quest-pill');
    const qDone = st.dailyKills >= st.dailyQuestGoal;
    qPill.classList.toggle('claimable', qDone);
    $('lobby-quest-text').textContent = qDone
      ? `CLAIM 300 💎 (EE Papers ${st.dailyKills}/${st.dailyQuestGoal})`
      : `Defeat EE Papers (${st.dailyKills}/${st.dailyQuestGoal}) → 300 💎`;

    // Bottom 5-Tab Nav
    const tabs = ['cards', 'skills', 'world', 'upgrade', 'biotree'];
    tabs.forEach(t => {
      const btn = $('nav-' + t);
      const unlocked = EE_STORE.isTabUnlocked(t);
      btn.classList.toggle('active', currentTab === t);
      btn.querySelector('.nav-ico').textContent = unlocked ? btn.dataset.icon : '🔒';
      btn.querySelector('.nav-lbl').textContent = unlocked ? btn.dataset.label : 'LOCKED';
    });

    // Red Notification Dots
    const canAffordUpgrade = st.coins >= EE_STORE.getCaffeineUpgradeCost() || st.coins >= EE_STORE.getEvolveCost();
    $('dot-upgrade').classList.toggle('show', canAffordUpgrade);
    $('dot-cards').classList.toggle('show', EE_STORE.isTabUnlocked('cards') && st.gems >= 100);
    $('dot-biotree').classList.toggle('show', EE_STORE.isTabUnlocked('biotree') && st.labPotions >= 2);

    // Active Tab Panel
    document.querySelectorAll('.hub-tab').forEach(el => el.classList.remove('active'));
    $('tab-' + currentTab).classList.add('active');

    if (currentTab === 'upgrade') renderUpgradeTab();
    else if (currentTab === 'cards') renderCardsTab();
    else if (currentTab === 'skills') renderSkillsTab();
    else if (currentTab === 'biotree') renderBioTreeTab();
  }

  /* ==================== TAB 4: UPGRADE & EVOLVE ==================== */
  function renderUpgradeTab() {
    const st = EE_STORE.get();
    const era = EE_STORE.getCurrentEra();
    $('subtab-upgrade').classList.toggle('active', upgradeSubTab === 'upgrade');
    $('subtab-evolve').classList.toggle('active', upgradeSubTab === 'evolve');
    const body = $('upgrade-list');
    body.innerHTML = '';

    if (upgradeSubTab === 'upgrade') {
      const cafCost = EE_STORE.getCaffeineUpgradeCost();
      const cafRate = EE_STORE.getCaffeineRate().toFixed(2);
      body.appendChild(makeItemCard('☕', `Caffeine Production (Lv.${st.caffeineProdLevel})`,
        `Current: ${cafRate}/s → +0.24/s per level`, `🪙 ${cafCost}`, st.coins < cafCost, () => {
          st.coins -= cafCost;
          st.caffeineProdLevel += 1;
          EE_STORE.save();
          EE_AUDIO.playUpgrade();
          refreshAllHub();
        }));

      const hpCost = EE_STORE.getBaseHpUpgradeCost();
      const baseHp = EE_STORE.getBaseHpValue();
      body.appendChild(makeItemCard('🏰', `Study Desk Base HP (Lv.${st.baseHpLevel})`,
        `Current: ${EE_BATTLE.formatCompact(baseHp)} HP (+22% per level)`, `🪙 ${hpCost}`, st.coins < hpCost, () => {
          st.coins -= hpCost;
          st.baseHpLevel += 1;
          EE_STORE.save();
          EE_AUDIO.playUpgrade();
          refreshAllHub();
        }));

      // Tier 2 & Tier 3 Unit Unlocks
      for (const u of era.units) {
        if (u.tier === 1) continue;
        const owned = st.unlockedTiers.includes(u.tier);
        const uCost = Math.round(u.unlockCost * EE_STORE.getSeasonScale());
        body.appendChild(makeItemCard(
          `<img src="${u.sprite}" alt="${u.name}"/>`,
          `Tier ${u.tier}: ${u.name}`,
          `${u.role} • Cost: ${u.cost} ☕ • ATK ${u.atk} / HP ${u.hp}`,
          owned ? 'UNLOCKED' : `🪙 ${uCost}`,
          owned || st.coins < uCost,
          () => {
            st.coins -= uCost;
            st.unlockedTiers.push(u.tier);
            EE_STORE.save();
            EE_AUDIO.playUpgrade();
            showToast(`Unlocked ${u.name}!`);
            refreshAllHub();
          },
          true
        ));
      }
    } else {
      const evoCost = EE_STORE.getEvolveCost();
      const nextIdx = (st.eraIndex + 1) % EE_DATA.ERAS.length;
      const nextEra = EE_DATA.ERAS[nextIdx];
      const isNewSeason = st.eraIndex >= EE_DATA.ERAS.length - 1;
      const box = document.createElement('div');
      box.className = 'gacha-hero-box';
      box.innerHTML = `
        <div style="font-size:44px;margin-bottom:4px;">${nextEra.badgeIcon}</div>
        <div class="outline-text" style="font-size:18px;font-weight:900;">
          ${isNewSeason ? `ADVANCE TO SEASON ${st.season + 1}!` : nextEra.name}
        </div>
        <div style="font-size:12px;color:#FDE047;margin:6px 0;font-weight:800;">
          Evolve to unlock better Biology EE units!
        </div>
        <div style="font-size:11px;color:#CBD5E1;line-height:1.45;margin-bottom:12px;">
          Evolving resets current era Coins & Upgrades (with a safe Anti-Soft-Lock starting floor).<br/>
          <b>Red Gems, Cards, Skills, Tickets & Bio-Tree Runes ALWAYS persist!</b>
        </div>
        <button id="btn-do-evolve" class="buy-btn gold" style="width:100%;padding:12px;font-size:15px;" ${st.coins < evoCost ? 'disabled' : ''}>
          EVOLVE — 🪙 ${EE_BATTLE.formatCompact(evoCost)}
        </button>
      `;
      body.appendChild(box);
      box.querySelector('#btn-do-evolve').onclick = () => {
        const res = EE_STORE.performEvolve();
        if (!res.ok) { showToast(res.reason); return; }
        EE_AUDIO.playVictory();
        showToast(res.newSeason ? `Welcome to Season ${EE_STORE.get().season}!` : `Evolved to ${EE_STORE.getCurrentEra().name}!`);
        upgradeSubTab = 'upgrade';
        currentTab = 'world';
        refreshAllHub();
      };
    }
  }

  /* ==================== TAB 1: CARDS GACHA ALTAR ==================== */
  function renderCardsTab() {
    const st = EE_STORE.get();
    const m = EE_STORE.getMultipliers();
    $('gacha-mults').textContent = `Global Boosts: ATK ×${m.atk.toFixed(2)} • HP ×${m.hp.toFixed(2)} • Coins ×${m.coins.toFixed(2)}`;
    $('btn-pull-1').disabled = st.gems < 100;
    $('btn-pull-10').disabled = st.gems < 900;

    const grid = $('card-grid');
    grid.innerHTML = '';
    for (const c of EE_DATA.CARDS) {
      const lv = st.cards[c.id] || 0;
      const rMeta = EE_DATA.RARITY_META[c.rarity];
      const el = document.createElement('div');
      el.className = `gacha-card ${c.rarity} ${lv === 0 ? 'unowned' : ''}`;
      el.innerHTML = `
        <div style="font-size:9px;font-weight:900;color:${rMeta.color};">${rMeta.label}</div>
        <div style="font-size:28px;margin:4px 0;">${c.icon}</div>
        <div style="font-size:11px;font-weight:900;line-height:1.15;">${c.name}</div>
        <div style="font-size:10px;color:#FDE047;margin-top:4px;font-weight:800;">${lv > 0 ? `Lv.${lv}` : 'Locked'}</div>
      `;
      grid.appendChild(el);
    }
  }

  function doGachaPull(count) {
    const res = EE_STORE.pullGacha(count);
    if (!res.ok) { showToast(res.reason); return; }
    const best = res.results.reduce((a, b) =>
      (['common','rare','epic','legendary'].indexOf(b.card.rarity) > ['common','rare','epic','legendary'].indexOf(a.card.rarity)) ? b : a
    );
    EE_AUDIO.playGacha(best.card.rarity);
    const list = $('gacha-modal-cards');
    list.innerHTML = res.results.map(r => {
      const rm = EE_DATA.RARITY_META[r.card.rarity];
      return `
        <div class="gacha-card ${r.card.rarity}" style="padding:10px 6px;">
          <div style="font-size:9px;font-weight:900;color:${rm.color};">${rm.label}</div>
          <div style="font-size:30px;margin:4px 0;">${r.card.icon}</div>
          <div style="font-size:11px;font-weight:900;">${r.card.name}</div>
          <div style="font-size:10px;color:#4ADE80;font-weight:900;">Lv.${r.newLevel}</div>
        </div>
      `;
    }).join('');
    $('modal-gacha').classList.add('open');
    refreshAllHub();
  }

  /* ==================== TAB 2: SKILLS ==================== */
  function renderSkillsTab() {
    const st = EE_STORE.get();
    const list = $('skills-list');
    list.innerHTML = '';
    for (const sk of EE_DATA.SKILLS) {
      const owned = st.unlockedSkills.includes(sk.id);
      const eqIdx = st.equippedSkills.indexOf(sk.id);
      let btnLabel = owned ? (eqIdx >= 0 ? `SLOT ${eqIdx + 1} ✓` : 'EQUIP') : `💎 ${sk.unlockGems}`;
      const disabled = !owned && st.gems < sk.unlockGems;
      list.appendChild(makeItemCard(sk.icon, `${sk.name} (${sk.type.toUpperCase()})`, sk.desc, btnLabel, disabled, () => {
        if (!owned) {
          st.gems -= sk.unlockGems;
          st.unlockedSkills.push(sk.id);
          EE_AUDIO.playUpgrade();
          showToast(`Unlocked ${sk.name}!`);
        } else if (eqIdx >= 0) {
          st.equippedSkills[eqIdx] = null;
          EE_AUDIO.playClick();
        } else {
          const empty = st.equippedSkills.indexOf(null);
          st.equippedSkills[empty >= 0 ? empty : 2] = sk.id;
          EE_AUDIO.playClick();
        }
        EE_STORE.save();
        refreshAllHub();
      }));
    }
  }

  /* ==================== TAB 5: BIO-TREE RUNES ==================== */
  function renderBioTreeTab() {
    const st = EE_STORE.get();
    $('biotree-potions').textContent = `🧪 Lab Potions: ${st.labPotions}`;
    const list = $('biotree-list');
    list.innerHTML = '';
    for (const r of EE_DATA.RUNES) {
      const lv = st.runes[r.id] || 0;
      const maxed = lv >= r.maxLv;
      const cost = r.baseCost + lv * 2;
      list.appendChild(makeItemCard(r.icon, `${r.name} (Lv.${lv}/${r.maxLv})`, r.desc,
        maxed ? 'MAX' : `🧪 ${cost}`, maxed || st.labPotions < cost, () => {
          st.labPotions -= cost;
          st.runes[r.id] = lv + 1;
          EE_STORE.save();
          EE_AUDIO.playUpgrade();
          refreshAllHub();
        }));
    }
  }

  function makeItemCard(iconHtml, title, desc, btnText, disabled, onClick, isHtmlIcon) {
    const row = document.createElement('div');
    row.className = 'item-card';
    row.innerHTML = `
      <div class="item-icon">${isHtmlIcon ? iconHtml : iconHtml}</div>
      <div class="item-info">
        <div class="item-name">${title}</div>
        <div class="item-desc">${desc}</div>
      </div>
      <button class="buy-btn" ${disabled ? 'disabled' : ''}>${btnText}</button>
    `;
    row.querySelector('button').onclick = onClick;
    return row;
  }

  /* ==================== BATTLE LAUNCH & HUD ==================== */
  function startBattle(opts) {
    lastBattleOpts = opts || { mode: 'campaign' };
    x2Claimed = false;
    EE_AUDIO.ensure();
    EE_AUDIO.playClick();
    transition(() => {
      showScreen('battle', false);
      buildBattleControls();
      EE_BATTLE.start(lastBattleOpts);
    });
  }

  function buildBattleControls() {
    const st = EE_STORE.get();
    const era = EE_STORE.getCurrentEra();
    $('battle-title-pill').textContent = lastBattleOpts.mode === 'dungeon'
      ? `🏰 ${lastBattleOpts.dungeon.name}`
      : `Battle ${st.battle}`;
    $('btn-speed').textContent = '1×';
    $('btn-speed').classList.remove('fast');

    // 3-Slot Skill Bar
    for (let i = 0; i < 3; i++) {
      const slot = $('skill-slot-' + i);
      const skId = st.equippedSkills[i];
      const def = EE_DATA.SKILLS.find(s => s.id === skId);
      slot.className = 'skill-slot';
      if (!def) {
        slot.innerHTML = '🔒<div class="cd-mask"></div>';
      } else {
        slot.classList.add(def.type === 'passive' ? 'passive' : 'ready');
        slot.innerHTML = `${def.icon}<div class="cd-mask"></div>`;
        slot.title = def.name;
      }
    }

    // 3-Slot Unit Summon Tray
    for (let t = 1; t <= 3; t++) {
      const u = era.units[t - 1];
      const card = $('summon-card-' + t);
      const unlocked = st.unlockedTiers.includes(t);
      card.classList.toggle('locked', !unlocked);
      card.innerHTML = unlocked ? `
        <img src="${u.sprite}" alt="${u.name}" />
        <div class="summon-name">${u.name}</div>
        <div class="summon-btn outline-text">☕ ${u.cost}</div>
      ` : `
        <div style="font-size:32px;margin:auto 0;">🔒</div>
        <div class="summon-name">Unlock in Upgrade</div>
        <div class="summon-btn" style="background:#475569;">LOCKED</div>
      `;
    }
  }

  function updateBattleHud(snap) {
    const st = EE_STORE.get();
    $('battle-coins-val').textContent = EE_BATTLE.formatCompact(snap.coinsEarned);
    $('battle-quest-val').textContent = `EE ${st.dailyKills}/${st.dailyQuestGoal}`;
    $('caffeine-val').textContent = snap.caffeine;
    $('caffeine-fill').style.width = `${Math.round(snap.caffeineRatio * 100)}%`;

    const boostBtn = $('btn-caffeine-boost');
    boostBtn.disabled = snap.boostCooldown > 0;
    boostBtn.innerHTML = snap.boostCooldown > 0
      ? `<span>WAIT</span><span>${snap.boostCooldown}s</span>`
      : `<span>FREE</span><span>☕ BOOST</span>`;

    if (snap.era) {
      for (let t = 1; t <= 3; t++) {
        const u = snap.era.units[t - 1];
        const card = $('summon-card-' + t);
        if (!card.classList.contains('locked')) {
          card.classList.toggle('unaffordable', snap.caffeine < u.cost);
        }
      }
    }

    for (let i = 0; i < 3; i++) {
      const slot = $('skill-slot-' + i);
      const cd = snap.skillCooldowns[i];
      slot.classList.toggle('cooling', cd > 0);
      const mask = slot.querySelector('.cd-mask');
      if (mask) mask.textContent = cd > 0 ? Math.ceil(cd) + 's' : '';
    }
  }

  function onBattleEnd(res) {
    lastBattleResult = res;
    $('end-title').textContent = res.won ? '🎉 VICTORY!' : '📄 EE OVERWHELMED!';
    $('end-title').style.color = res.won ? '#4ADE80' : '#EF4444';
    $('end-summary').innerHTML = `
      EE Papers Shredded: <b>${res.kills}</b><br/>
      Study Coins Earned: <b>🪙 +${EE_BATTLE.formatCompact(res.coins)}</b>
      ${res.gems ? `<br/>Red Grade Gems: <b>💎 +${res.gems}</b>` : ''}
      ${res.potions ? `<br/>Bio-Tree Lab Potions: <b>🧪 +${res.potions}</b>` : ''}
    `;
    $('btn-end-x2').style.display = (res.won && res.coins > 0) ? 'inline-block' : 'none';
    $('btn-end-x2').disabled = false;
    $('btn-end-x2').textContent = 'COLLECT ×2';
    $('modal-end').classList.add('open');
  }

  /* ==================== MODALS & GLOBAL EVENTS ==================== */
  function openDungeonModal() {
    const st = EE_STORE.get();
    const list = $('dungeon-list');
    list.innerHTML = '';
    for (const d of EE_DATA.DUNGEONS) {
      list.appendChild(makeItemCard(d.icon, d.name, `${d.desc} (💎+${d.rewardGems} 🧪+${d.rewardPotions})`,
        `🎫 ${d.ticketCost}`, st.tickets < d.ticketCost, () => {
          st.tickets -= d.ticketCost;
          EE_STORE.save();
          $('modal-dungeon').classList.remove('open');
          startBattle({ mode: 'dungeon', dungeon: d });
        }));
    }
    $('modal-dungeon').classList.add('open');
  }

  function openSettingsModal() {
    const st = EE_STORE.get();
    const meta = EE_STORE.getActiveProfileMeta();
    $('settings-profile-label').textContent = `Active Profile: ${meta.name}`;
    $('slider-music').value = Math.round(st.musicVol * 100);
    $('slider-sfx').value = Math.round(st.sfxVol * 100);
    $('btn-mute-toggle').textContent = st.muted ? '🔇 UNMUTE AUDIO' : '🔊 MUTE AUDIO';
    $('modal-settings').classList.add('open');
  }

  function bindGlobalEvents() {
    // Bottom 5 Tabs
    ['cards', 'skills', 'world', 'upgrade', 'biotree'].forEach(t => {
      $('nav-' + t).onclick = () => {
        EE_AUDIO.ensure();
        EE_AUDIO.playClick();
        if (!EE_STORE.isTabUnlocked(t)) {
          const req = t === 'cards' ? 'Win Battle 1' : t === 'skills' ? 'Reach Era 2 (or 2 Wins)' : 'Reach Era 3 (or 3 Wins)';
          showToast(`🔒 ${req} to unlock!`);
          return;
        }
        currentTab = t;
        refreshAllHub();
      };
    });

    // World Lobby buttons
    $('btn-play').onclick = () => startBattle({ mode: 'campaign' });
    $('btn-dungeon').onclick = () => { EE_AUDIO.playClick(); openDungeonModal(); };
    $('btn-settings').onclick = () => { EE_AUDIO.playClick(); openSettingsModal(); };
    $('hud-profile-chip').onclick = () => { EE_AUDIO.playClick(); openSettingsModal(); };
    $('btn-season-prev').onclick = () => {
      const st = EE_STORE.get();
      if (st.season > 1) { st.season--; EE_STORE.save(); refreshAllHub(); }
    };
    $('btn-season-next').onclick = () => {
      const st = EE_STORE.get();
      if (st.season < st.maxUnlockedSeason) { st.season++; EE_STORE.save(); refreshAllHub(); }
    };
    $('lobby-quest-pill').onclick = () => {
      const st = EE_STORE.get();
      if (st.dailyKills >= st.dailyQuestGoal) {
        st.gems += 300;
        st.tickets += 1;
        st.dailyKills = 0;
        st.dailyQuestGoal += 6;
        EE_STORE.save();
        EE_AUDIO.playVictory();
        showToast('Quest Complete! +300 💎 & +1 🎫');
        refreshAllHub();
      } else {
        showToast(`Defeat ${st.dailyQuestGoal - st.dailyKills} more EE Papers!`);
      }
    };
    $('pill-tickets').onclick = () => {
      const st = EE_STORE.get();
      if (st.tickets === 0) { st.tickets += 1; EE_STORE.save(); showToast('Free Daily Lab Pass Ticket +1 🎫!'); refreshAllHub(); }
      else openDungeonModal();
    };
    $('pill-gems').onclick = () => {
      if (EE_STORE.isTabUnlocked('cards')) { currentTab = 'cards'; refreshAllHub(); }
      else showToast('Win Battle 1 to unlock the Card Gacha Altar!');
    };

    // Upgrade sub-tabs
    $('subtab-upgrade').onclick = () => { EE_AUDIO.playClick(); upgradeSubTab = 'upgrade'; renderUpgradeTab(); };
    $('subtab-evolve').onclick = () => { EE_AUDIO.playClick(); upgradeSubTab = 'evolve'; renderUpgradeTab(); };

    // Gacha pulls
    $('btn-pull-1').onclick = () => doGachaPull(1);
    $('btn-pull-10').onclick = () => doGachaPull(10);
    $('btn-gacha-close').onclick = () => $('modal-gacha').classList.remove('open');

    // Battle controls
    for (let t = 1; t <= 3; t++) {
      $('summon-card-' + t).onclick = () => EE_BATTLE.summonUnit(t);
    }
    for (let i = 0; i < 3; i++) {
      $('skill-slot-' + i).onclick = () => EE_BATTLE.castSkill(i);
    }
    $('btn-speed').onclick = () => {
      const sp = EE_BATTLE.toggleSpeed();
      $('btn-speed').textContent = sp + '×';
      $('btn-speed').classList.toggle('fast', sp === 2);
    };
    $('btn-caffeine-boost').onclick = () => EE_BATTLE.triggerCaffeineBoost();
    $('btn-pause').onclick = () => {
      EE_AUDIO.playClick();
      EE_BATTLE.setPaused(true);
      $('modal-pause').classList.add('open');
    };
    $('btn-resume').onclick = () => {
      EE_AUDIO.playClick();
      $('modal-pause').classList.remove('open');
      EE_BATTLE.setPaused(false);
    };
    $('btn-restart-battle').onclick = () => {
      $('modal-pause').classList.remove('open');
      EE_BATTLE.setPaused(false);
      startBattle(lastBattleOpts);
    };
    $('btn-retreat').onclick = () => {
      $('modal-pause').classList.remove('open');
      EE_BATTLE.setPaused(false);
      EE_BATTLE.stop();
      transition(() => { showScreen('hub', false); refreshAllHub(); });
    };

    // End battle modal
    $('btn-end-x2').onclick = () => {
      if (x2Claimed || !lastBattleResult) return;
      x2Claimed = true;
      const st = EE_STORE.get();
      st.coins += lastBattleResult.coins;
      EE_STORE.save();
      EE_AUDIO.playCoin();
      $('btn-end-x2').disabled = true;
      $('btn-end-x2').textContent = 'CLAIMED ×2 ✓';
      showToast(`Bonus +${lastBattleResult.coins} 🪙 claimed!`);
    };
    $('btn-end-next').onclick = () => {
      $('modal-end').classList.remove('open');
      transition(() => { showScreen('hub', false); refreshAllHub(); });
    };
    $('btn-end-retry').onclick = () => {
      $('modal-end').classList.remove('open');
      startBattle(lastBattleOpts);
    };

    // Dungeon modal close
    $('btn-dungeon-close').onclick = () => $('modal-dungeon').classList.remove('open');

    // Settings modal
    $('slider-music').oninput = e => {
      const st = EE_STORE.get();
      st.musicVol = Number(e.target.value) / 100;
      EE_STORE.save();
      EE_AUDIO.syncVolumes();
    };
    $('slider-sfx').oninput = e => {
      const st = EE_STORE.get();
      st.sfxVol = Number(e.target.value) / 100;
      EE_STORE.save();
      EE_AUDIO.syncVolumes();
    };
    $('btn-mute-toggle').onclick = () => {
      const st = EE_STORE.get();
      st.muted = !st.muted;
      EE_STORE.save();
      EE_AUDIO.syncVolumes();
      $('btn-mute-toggle').textContent = st.muted ? '🔇 UNMUTE AUDIO' : '🔊 MUTE AUDIO';
    };
    $('btn-switch-profile').onclick = () => {
      EE_AUDIO.playClick();
      $('modal-settings').classList.remove('open');
      transition(() => {
        renderProfileSelect();
        showScreen('profile', false);
      });
    };
    $('btn-reset-profile').onclick = () => {
      EE_STORE.resetCurrentProfile();
      EE_AUDIO.playClick();
      $('modal-settings').classList.remove('open');
      showToast('Profile reset to Season 1: Battle 1!');
      refreshAllHub();
    };
    $('btn-settings-close').onclick = () => $('modal-settings').classList.remove('open');

    // Keyboard shortcuts
    window.addEventListener('keydown', e => {
      if (!$('screen-battle').classList.contains('active')) return;
      if (e.key === '1') EE_BATTLE.summonUnit(1);
      else if (e.key === '2') EE_BATTLE.summonUnit(2);
      else if (e.key === '3') EE_BATTLE.summonUnit(3);
      else if (e.key.toLowerCase() === 'q') EE_BATTLE.castSkill(0);
      else if (e.key.toLowerCase() === 'w') EE_BATTLE.castSkill(1);
      else if (e.key.toLowerCase() === 'e') EE_BATTLE.castSkill(2);
      else if (e.code === 'Space') { e.preventDefault(); $('btn-speed').click(); }
      else if (e.key === 'Escape') {
        if ($('modal-pause').classList.contains('open')) $('btn-resume').click();
        else $('btn-pause').click();
      }
    });
  }

  return { init };
})();

window.addEventListener('DOMContentLoaded', () => EE_UI.init());
