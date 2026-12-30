/* ==========================================================================
   EE WARRIOR — 60 FPS HiDPI 2D Canvas Tug-of-War Battle Engine
   ========================================================================== */

window.EE_BATTLE = (function () {
  const W = 450;
  const H = 380;
  const LANE_Y = 278;
  const PLAYER_BASE_X = 52;
  const ENEMY_BASE_X = 398;

  const imgCache = {};
  function getImg(src) {
    if (!src) return null;
    if (!imgCache[src]) {
      const im = new Image();
      im.src = src;
      imgCache[src] = im;
    }
    return imgCache[src];
  }

  let canvas = null;
  let ctx = null;
  let rafId = null;
  let lastTs = 0;

  let running = false;
  let paused = false;
  let speedMult = 1;
  let elapsed = 0;
  let hitStop = 0;
  let shakeTrauma = 0;

  let mode = 'campaign'; // 'campaign' | 'dungeon'
  let dungeonDef = null;
  let era = null;
  let seasonScale = 1;
  let mults = null;

  let caffeine = 0;
  let maxCaffeineDisplay = 100;
  let coinsEarned = 0;
  let killsThisBattle = 0;
  let boostCooldown = 0;
  let rushTimer = 0;
  let freezeTimer = 0;
  let skillBannerText = '';
  let skillBannerTimer = 0;
  let bossBannerText = '';
  let bossBannerTimer = 0;

  let playerBase = null;
  let enemyBase = null;
  let units = [];
  let projectiles = [];
  let particles = [];
  let floaters = [];
  let pendingSpawns = [];
  let skillCooldowns = [0, 0, 0];
  let callbacks = {};

  function preloadAll() {
    [
      'assets/bg_battle_notebook.png', 'assets/bg_lobby_library.png',
      'assets/base_player_desk.png', 'assets/base_enemy_ee_fortress.png',
      'assets/hero_t1_pencil.png', 'assets/hero_t2_ranged.png', 'assets/hero_t3_heavy.png',
      'assets/enemy_ee_sheet.png', 'assets/enemy_ee_ranged.png', 'assets/enemy_ee_boss.png'
    ].forEach(getImg);
  }

  function init(canvasEl, cbs) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    callbacks = cbs || {};
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    preloadAll();
  }

  function start(opts) {
    stop();
    mode = (opts && opts.mode) || 'campaign';
    dungeonDef = (opts && opts.dungeon) || null;
    era = EE_STORE.getCurrentEra();
    seasonScale = EE_STORE.getSeasonScale();
    mults = EE_STORE.getMultipliers();

    const pBaseHp = EE_STORE.getBaseHpValue();
    const eBaseHp = mode === 'dungeon'
      ? Math.round(era.enemyBaseHp * seasonScale * (dungeonDef.id === 'boss_viva' ? 1.35 : 1.1))
      : Math.round(era.enemyBaseHp * seasonScale);

    playerBase = { x: PLAYER_BASE_X, y: LANE_Y - 12, hp: pBaseHp, maxHp: pBaseHp, hitFlash: 0, shake: 0 };
    enemyBase  = { x: ENEMY_BASE_X,  y: LANE_Y - 12, hp: eBaseHp, maxHp: eBaseHp, hitFlash: 0, shake: 0 };

    caffeine = era.units[0].cost + 1; // Start with enough Caffeine to immediately summon 1 unit!
    coinsEarned = 0;
    killsThisBattle = 0;
    boostCooldown = 0;
    rushTimer = 0;
    freezeTimer = 0;
    skillBannerTimer = 0;
    bossBannerTimer = 0;
    elapsed = 0;
    hitStop = 0;
    shakeTrauma = 0;
    speedMult = 1;
    paused = false;

    units = [];
    projectiles = [];
    particles = [];
    floaters = [];
    skillCooldowns = [0, 0, 0];
    buildWaveSchedule();

    running = true;
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
    if (callbacks.onHudUpdate) callbacks.onHudUpdate(getHudSnapshot());
  }

  function buildWaveSchedule() {
    pendingSpawns = [];
    if (mode === 'dungeon' && dungeonDef) {
      if (dungeonDef.id === 'draft_rush') {
        for (let i = 0; i < 14; i++) {
          pendingSpawns.push({ t: 1.5 + i * 2.2, tier: i % 4 === 3 ? 2 : 1 });
        }
        pendingSpawns.push({ t: 34, tier: 3, bossAnnounce: 'DRAFT RUSH EXAMINER!' });
      } else if (dungeonDef.id === 'boss_viva') {
        pendingSpawns.push({ t: 2.0, tier: 1 });
        pendingSpawns.push({ t: 6.0, tier: 3, bossAnnounce: 'VIVA VOCE BOSS #1!' });
        pendingSpawns.push({ t: 18.0, tier: 2 });
        pendingSpawns.push({ t: 24.0, tier: 3, bossAnnounce: 'VIVA VOCE BOSS #2!' });
      } else {
        for (let i = 0; i < 16; i++) {
          pendingSpawns.push({ t: 1.2 + i * 1.9, tier: (i % 3 === 2) ? 2 : 1 });
        }
        pendingSpawns.push({ t: 33, tier: 3, bossAnnounce: 'CITATION BLITZ BOSS!' });
      }
      return;
    }

    for (const w of era.waves) {
      for (let i = 0; i < w.count; i++) {
        pendingSpawns.push({
          t: w.t + i * (w.gap || 0),
          tier: w.tier,
          bossAnnounce: i === 0 ? w.bossAnnounce : null
        });
      }
    }
    pendingSpawns.sort((a, b) => a.t - b.t);
  }

  function stop() {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function setPaused(p) {
    paused = p;
    EE_AUDIO.setDucked(p);
  }

  function toggleSpeed() {
    speedMult = speedMult === 1 ? 2 : 1;
    EE_AUDIO.playClick();
    return speedMult;
  }

  function triggerCaffeineBoost() {
    if (!running || paused || boostCooldown > 0) return false;
    const gain = Math.round(18 + era.units[2].cost * 1.6);
    caffeine += gain;
    boostCooldown = 25;
    EE_AUDIO.playUpgrade();
    spawnFloater(80, H - 30, `+${gain} CAFFEINE!`, '#22C55E', 16);
    spawnParticles(90, H - 40, '#22C55E', 14, 'spark');
    return true;
  }

  function summonUnit(tier) {
    if (!running || paused) return false;
    const st = EE_STORE.get();
    if (!st.unlockedTiers.includes(tier)) return false;
    const def = era.units[tier - 1];
    if (!def || caffeine < def.cost) return false;

    caffeine -= def.cost;
    spawnUnitEntity('player', def);
    EE_AUDIO.playSummon();
    return true;
  }

  function spawnUnitEntity(team, def) {
    const isPlayer = team === 'player';
    const hp = isPlayer
      ? Math.round(def.hp * seasonScale * mults.hp)
      : Math.round(def.hp * seasonScale * (mode === 'dungeon' ? 1.15 : 1.0));
    const atk = isPlayer
      ? Math.round(def.atk * seasonScale * mults.atk)
      : Math.round(def.atk * seasonScale);

    const yJitter = (Math.random() - 0.5) * 28;
    units.push({
      team,
      tier: def.tier,
      name: def.name,
      x: isPlayer ? PLAYER_BASE_X + 24 : ENEMY_BASE_X - 24,
      y: LANE_Y + yJitter,
      hp, maxHp: hp,
      atk,
      range: def.range,
      atkSpeed: def.atkSpeed,
      atkCd: 0.15,
      speed: def.speed,
      sprite: def.sprite,
      scale: def.scale || 1,
      projColor: def.projColor || null,
      projShape: def.projShape || 'dart',
      aoe: def.aoe || 0,
      coin: def.coin || 0,
      isBoss: !!def.isBoss,
      hopPhase: Math.random() * Math.PI * 2,
      lunge: 0,
      hitFlash: 0
    });
  }

  function castSkill(slotIndex) {
    if (!running || paused) return false;
    const st = EE_STORE.get();
    const skillId = st.equippedSkills[slotIndex];
    if (!skillId) return false;
    const def = EE_DATA.SKILLS.find(s => s.id === skillId);
    if (!def || def.type === 'passive') return false;
    if (skillCooldowns[slotIndex] > 0) return false;

    skillCooldowns[slotIndex] = def.cooldown;
    EE_AUDIO.playSkill();
    shakeTrauma = Math.min(1, shakeTrauma + 0.55);
    skillBannerText = `${def.icon} ${def.name.toUpperCase()}!`;
    skillBannerTimer = 1.6;

    const baseDmg = Math.round(era.units[1].atk * 2.4 * seasonScale * mults.atk);

    if (skillId === 'ctrl_z_freeze') {
      freezeTimer = 4.0;
      for (const u of units) {
        if (u.team === 'enemy') {
          damageUnit(u, Math.round(baseDmg * 0.55), '#38BDF8');
          spawnParticles(u.x, u.y - 18, '#38BDF8', 8, 'spark');
        }
      }
    } else if (skillId === 'red_pen_meteor') {
      for (const u of units) {
        if (u.team === 'enemy') {
          damageUnit(u, Math.round(baseDmg * 1.45), '#EF4444');
          spawnParticles(u.x, u.y - 16, '#EF4444', 12, 'paper');
        }
      }
    } else if (skillId === 'caffeine_rush') {
      caffeine += 18;
      rushTimer = 6.0;
      spawnFloater(W * 0.5, LANE_Y - 70, '+18 CAFFEINE & HASTE!', '#FACC15', 16);
    } else if (skillId === 'study_surge') {
      for (let i = 0; i < 3; i++) {
        spawnUnitEntity('player', era.units[i === 2 && st.unlockedTiers.includes(2) ? 1 : 0]);
      }
    } else if (skillId === 'shredder_wave') {
      for (const u of units) {
        if (u.team === 'enemy') {
          u.x = Math.min(ENEMY_BASE_X - 28, u.x + 75);
          damageUnit(u, Math.round(baseDmg * 1.1), '#A855F7');
          spawnParticles(u.x, u.y - 14, '#F7F1DF', 10, 'paper');
        }
      }
    }
    return true;
  }

  function damageUnit(target, dmg, color) {
    target.hp -= dmg;
    target.hitFlash = 0.14;
    spawnFloater(target.x, target.y - 34, `-${dmg}`, color || '#FFFFFF', dmg > 50 ? 14 : 12);
    if (target.hp <= 0) {
      if (target.team === 'enemy') {
        killsThisBattle++;
        const earned = Math.round(target.coin * seasonScale * mults.coins);
        coinsEarned += earned;
        const st = EE_STORE.get();
        st.dailyKills = Math.min(st.dailyQuestGoal, st.dailyKills + 1);
        st.totalKills += 1;
        EE_AUDIO.playPaperRip();
        EE_AUDIO.playCoin();
        spawnParticles(target.x, target.y - 18, '#F7F1DF', target.isBoss ? 24 : 12, 'paper');
        spawnFloater(target.x + 8, target.y - 48, `+${earned}🪙`, '#F59E0B', 13);
        if (target.isBoss) {
          hitStop = 0.065;
          shakeTrauma = 0.85;
        }
      } else {
        spawnParticles(target.x, target.y - 16, '#38BDF8', 8, 'spark');
      }
    }
  }

  function spawnParticles(x, y, color, count, kind) {
    for (let i = 0; i < count; i++) {
      if (particles.length > 160) particles.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 115;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: kind === 'paper' ? (5 + Math.random() * 5) : (3 + Math.random() * 4),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        color,
        kind: kind || 'spark',
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8
      });
    }
  }

  function spawnFloater(x, y, text, color, size) {
    if (floaters.length > 40) floaters.shift();
    floaters.push({ x, y, text, color, size: size || 13, life: 0.75, maxLife: 0.75 });
  }

  function loop(ts) {
    if (!running) return;
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    if (!paused) {
      if (hitStop > 0) {
        hitStop -= rawDt;
      } else {
        step(rawDt * speedMult);
      }
    }

    render();
    if (callbacks.onHudUpdate) callbacks.onHudUpdate(getHudSnapshot());
    rafId = requestAnimationFrame(loop);
  }

  function step(dt) {
    elapsed += dt;
    shakeTrauma = Math.max(0, shakeTrauma - dt * 1.9);
    if (boostCooldown > 0) boostCooldown = Math.max(0, boostCooldown - dt);
    if (rushTimer > 0) rushTimer = Math.max(0, rushTimer - dt);
    if (freezeTimer > 0) freezeTimer = Math.max(0, freezeTimer - dt);
    if (skillBannerTimer > 0) skillBannerTimer = Math.max(0, skillBannerTimer - dt);
    if (bossBannerTimer > 0) bossBannerTimer = Math.max(0, bossBannerTimer - dt);
    for (let i = 0; i < 3; i++) {
      if (skillCooldowns[i] > 0) skillCooldowns[i] = Math.max(0, skillCooldowns[i] - dt);
    }

    // Passive Caffeine Regeneration
    caffeine += EE_STORE.getCaffeineRate() * dt;
    if (caffeine > maxCaffeineDisplay) maxCaffeineDisplay = Math.ceil(caffeine / 50) * 50;

    // Scripted Enemy Wave Spawner
    while (pendingSpawns.length > 0 && pendingSpawns[0].t <= elapsed) {
      const sp = pendingSpawns.shift();
      const eDef = era.enemies[Math.min(era.enemies.length - 1, sp.tier - 1)];
      spawnUnitEntity('enemy', eDef);
      if (sp.bossAnnounce) {
        bossBannerText = `⚠️ ${sp.bossAnnounce}`;
        bossBannerTimer = 2.6;
        shakeTrauma = Math.min(1, shakeTrauma + 0.45);
      }
    }
    // Endless reinforcement trickle after main waves if battle still going
    if (pendingSpawns.length === 0 && Math.floor(elapsed) % 6 === 0 && Math.random() < dt * 1.2) {
      spawnUnitEntity('enemy', era.enemies[Math.random() < 0.35 ? 1 : 0]);
    }

    // Update Units
    for (const u of units) {
      if (u.hp <= 0) continue;
      if (u.hitFlash > 0) u.hitFlash -= dt;
      if (u.lunge > 0) u.lunge = Math.max(0, u.lunge - dt * 6);

      const isPlayer = u.team === 'player';
      const frozen = !isPlayer && freezeTimer > 0;
      const haste = isPlayer && rushTimer > 0 ? 1.45 : 1.0;

      // Find nearest opposing target
      let target = null;
      let bestDist = Infinity;
      for (const other of units) {
        if (other.hp <= 0 || other.team === u.team) continue;
        const d = Math.abs(other.x - u.x);
        if (d < bestDist) { bestDist = d; target = other; }
      }
      const oppBase = isPlayer ? enemyBase : playerBase;
      const baseDist = Math.abs(oppBase.x - u.x);
      let hittingBase = false;
      if (baseDist < bestDist) {
        bestDist = baseDist;
        target = oppBase;
        hittingBase = true;
      }

      if (bestDist <= u.range) {
        u.atkCd -= dt * haste * (frozen ? 0.15 : 1.0);
        if (u.atkCd <= 0) {
          u.atkCd = u.atkSpeed;
          u.lunge = 1.0;
          const isCrit = isPlayer && Math.random() < mults.crit;
          const dmg = Math.round(u.atk * (isCrit ? 2.0 : 1.0));
          if (u.projColor) {
            EE_AUDIO.playRanged();
            projectiles.push({
              team: u.team,
              x: u.x + (isPlayer ? 14 : -14),
              y: u.y - 22,
              tx: target.x,
              ty: target.y - 18,
              speed: 270,
              dmg,
              isCrit,
              color: u.projColor,
              shape: u.projShape,
              aoe: u.aoe,
              hittingBase
            });
          } else {
            EE_AUDIO.playHit();
            if (hittingBase) {
              damageBase(oppBase, dmg, isPlayer);
            } else {
              damageUnit(target, dmg, isCrit ? '#FACC15' : '#FFFFFF');
              if (u.aoe > 0) {
                for (const splash of units) {
                  if (splash !== target && splash.hp > 0 && splash.team !== u.team && Math.abs(splash.x - target.x) <= u.aoe) {
                    damageUnit(splash, Math.round(dmg * 0.6), '#F59E0B');
                  }
                }
              }
            }
          }
        }
      } else if (!frozen) {
        u.x += (isPlayer ? 1 : -1) * u.speed * haste * dt;
        u.hopPhase += dt * 11 * haste;
      }
    }

    // Update Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      const dx = p.tx - p.x;
      const dy = p.ty - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 14) {
        const isPlayer = p.team === 'player';
        if (p.hittingBase) {
          damageBase(isPlayer ? enemyBase : playerBase, p.dmg, isPlayer);
        } else {
          let hitOne = false;
          for (const u of units) {
            if (u.hp <= 0 || u.team === p.team) continue;
            const d = Math.abs(u.x - p.tx);
            if ((p.aoe > 0 && d <= p.aoe) || (!hitOne && d <= 28)) {
              damageUnit(u, p.dmg, p.isCrit ? '#FACC15' : p.color);
              hitOne = true;
              if (!p.aoe) break;
            }
          }
          if (!hitOne && Math.abs((isPlayer ? enemyBase.x : playerBase.x) - p.tx) < 42) {
            damageBase(isPlayer ? enemyBase : playerBase, p.dmg, isPlayer);
          }
        }
        spawnParticles(p.tx, p.ty, p.color, p.aoe > 0 ? 12 : 5, 'spark');
        projectiles.splice(i, 1);
      } else {
        p.x += (dx / dist) * p.speed * dt;
        p.y += (dy / dist) * p.speed * dt;
      }
    }

    // Cleanup dead units
    units = units.filter(u => u.hp > 0);

    // Base animations
    if (playerBase.hitFlash > 0) playerBase.hitFlash -= dt;
    if (enemyBase.hitFlash > 0) enemyBase.hitFlash -= dt;

    // Particles & Floaters
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 240 * dt;
      pt.rot += pt.vrot * dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.life -= dt;
      f.y -= 28 * dt;
      if (f.life <= 0) floaters.splice(i, 1);
    }

    // Check End States
    if (enemyBase.hp <= 0) {
      finishBattle(true);
    } else if (playerBase.hp <= 0) {
      finishBattle(false);
    }
  }

  function damageBase(base, dmg, byPlayer) {
    base.hp = Math.max(0, base.hp - dmg);
    base.hitFlash = 0.14;
    shakeTrauma = Math.min(1, shakeTrauma + 0.18);
    spawnFloater(base.x, base.y - 68, `-${dmg}`, byPlayer ? '#FACC15' : '#EF4444', 14);
    spawnParticles(base.x, base.y - 24, byPlayer ? '#F7F1DF' : '#38BDF8', 6, byPlayer ? 'paper' : 'spark');
  }

  function finishBattle(won) {
    running = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    const st = EE_STORE.get();
    let bonusCoins = 0;
    let bonusGems = 0;
    let bonusPotions = 0;

    if (won) {
      EE_AUDIO.playVictory();
      st.totalWins += 1;
      if (mode === 'dungeon' && dungeonDef) {
        bonusGems = dungeonDef.rewardGems;
        bonusPotions = dungeonDef.rewardPotions;
        st.gems += bonusGems;
        st.labPotions += bonusPotions;
      } else {
        bonusCoins = Math.round(era.victoryCoins * seasonScale * mults.coins);
        bonusGems = era.victoryGems;
        bonusPotions = 1;
        st.coins += coinsEarned + bonusCoins;
        st.gems += bonusGems;
        st.labPotions += bonusPotions;
        st.tickets += 1;
        st.highestEraCleared = Math.max(st.highestEraCleared, st.eraIndex);
      }
    } else {
      EE_AUDIO.playDefeat();
      st.coins += coinsEarned;
    }
    EE_STORE.save();

    if (callbacks.onBattleEnd) {
      callbacks.onBattleEnd({
        won, mode, dungeonDef,
        coins: coinsEarned + bonusCoins,
        gems: bonusGems,
        potions: bonusPotions,
        kills: killsThisBattle
      });
    }
  }

  function render() {
    if (!ctx) return;
    ctx.save();
    if (shakeTrauma > 0.01) {
      const mag = shakeTrauma * shakeTrauma * 7;
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    // 1. Era Background
    const bgImg = getImg(era ? era.bg : 'assets/bg_battle_notebook.png');
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      ctx.drawImage(bgImg, 0, 0, W, H);
    } else {
      ctx.fillStyle = '#E8DFC5';
      ctx.fillRect(0, 0, W, H);
    }
    if (era && era.tintOverlay) {
      ctx.fillStyle = era.tintOverlay;
      ctx.fillRect(0, 0, W, H);
    }
    if (freezeTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Bases
    drawBase(playerBase, getImg('assets/base_player_desk.png'), '#22C55E');
    drawBase(enemyBase, getImg('assets/base_enemy_ee_fortress.png'), '#EF4444');

    // 3. Depth-sorted Units
    const sorted = units.slice().sort((a, b) => a.y - b.y);
    for (const u of sorted) {
      drawUnit(u);
    }

    // 4. Projectiles
    for (const p of projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#1A1E2E';
      ctx.lineWidth = 2;
      if (p.shape === 'beam') {
        ctx.fillRect(-10, -3, 20, 6);
        ctx.strokeRect(-10, -3, 20, 6);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.aoe > 0 ? 7 : 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5. Particles
    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = '#1A1E2E';
      ctx.lineWidth = 1.2;
      if (pt.kind === 'paper') {
        ctx.fillRect(-pt.size * 0.6, -pt.size * 0.4, pt.size * 1.2, pt.size * 0.8);
        ctx.strokeRect(-pt.size * 0.6, -pt.size * 0.4, pt.size * 1.2, pt.size * 0.8);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Floating Damage & Coin Popups
    for (const f of floaters) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life / 0.35);
      ctx.font = `900 ${f.size}px "Fredoka", "Nunito", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#1A1E2E';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    // 7. Skill & Boss Banners
    if (bossBannerTimer > 0) {
      drawBanner(bossBannerText, 88, '#EF4444');
    }
    if (skillBannerTimer > 0) {
      drawBanner(skillBannerText, 128, '#38BDF8');
    }

    ctx.restore();
  }

  function drawBanner(text, y, bgColor) {
    ctx.save();
    ctx.fillStyle = bgColor;
    ctx.strokeStyle = '#1A1E2E';
    ctx.lineWidth = 3;
    const bw = 310, bh = 32;
    const bx = (W - bw) / 2;
    ctx.beginPath();
    ctx.roundRect(bx, y - bh / 2, bw, bh, 12);
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 14px "Fredoka", "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#1A1E2E';
    ctx.lineWidth = 3;
    ctx.strokeText(text, W / 2, y + 5);
    ctx.fillText(text, W / 2, y + 5);
    ctx.restore();
  }

  function drawBase(base, img, barColor) {
    if (!base) return;
    const bw = 96, bh = 96;
    ctx.save();
    ctx.translate(base.x, base.y);
    if (base.hitFlash > 0) ctx.translate((Math.random() - 0.5) * 4, 0);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -bw / 2, -bh + 24, bw, bh);
    }
    // Base HP Bar (exact Slime Warrior style)
    const pct = Math.max(0, base.hp / base.maxHp);
    const barW = 66, barH = 11, barY = -bh + 12;
    ctx.fillStyle = '#1A1E2E';
    ctx.beginPath(); ctx.roundRect(-barW / 2 - 2, barY - 2, barW + 4, barH + 4, 6); ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.roundRect(-barW / 2, barY, barW, barH, 4); ctx.fill();
    ctx.fillStyle = barColor;
    ctx.beginPath(); ctx.roundRect(-barW / 2, barY, barW * pct, barH, 4); ctx.fill();

    ctx.font = '900 13px "Fredoka", "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#1A1E2E';
    const hpStr = formatCompact(Math.ceil(base.hp));
    ctx.strokeText(hpStr, 0, barY - 5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(hpStr, 0, barY - 5);
    ctx.restore();
  }

  function drawUnit(u) {
    const img = getImg(u.sprite);
    const hop = Math.abs(Math.sin(u.hopPhase)) * 5;
    const squashX = 1 + Math.sin(u.hopPhase * 2) * 0.05;
    const squashY = 1 - Math.sin(u.hopPhase * 2) * 0.05;
    const lungeX = (u.team === 'player' ? 1 : -1) * u.lunge * 10;
    const size = 54 * u.scale;

    ctx.save();
    ctx.translate(u.x + lungeX, u.y);

    // Subtle ground shadow + era aura ring
    ctx.fillStyle = u.team === 'player' ? 'rgba(26,30,46,0.28)' : 'rgba(239,68,68,0.26)';
    ctx.beginPath();
    ctx.ellipse(0, 4, size * 0.32, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -hop);
    ctx.scale(squashX, squashY);

    if (img && img.complete && img.naturalWidth > 0) {
      if (u.hitFlash > 0) ctx.filter = 'brightness(1.75)';
      ctx.drawImage(img, -size / 2, -size + 6, size, size);
      ctx.filter = 'none';
    }
    ctx.restore();

    // Overhead mini HP bar when injured or Boss
    if (u.hp < u.maxHp || u.isBoss) {
      const bw = u.isBoss ? 50 : 32;
      const bh = u.isBoss ? 7 : 5;
      const bx = u.x - bw / 2;
      const by = u.y - size - 4;
      ctx.fillStyle = '#1A1E2E';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = u.team === 'player' ? '#22C55E' : '#EF4444';
      ctx.fillRect(bx, by, bw * Math.max(0, u.hp / u.maxHp), bh);
    }
  }

  function formatCompact(n) {
    if (n >= 10000) return (n / 1000).toFixed(1) + 'k';
    return String(n);
  }

  function getHudSnapshot() {
    return {
      running, paused, speedMult,
      caffeine: Math.floor(caffeine),
      caffeineRatio: Math.min(1, caffeine / Math.max(10, era ? era.units[2].cost * 2 : 20)),
      coinsEarned,
      boostCooldown: Math.ceil(boostCooldown),
      skillCooldowns: skillCooldowns.slice(),
      era
    };
  }

  return {
    init, start, stop, setPaused, toggleSpeed,
    summonUnit, castSkill, triggerCaffeineBoost,
    getHudSnapshot, formatCompact
  };
})();
