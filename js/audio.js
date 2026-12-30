/* ==========================================================================
   EE WARRIOR — Web Audio Procedural Synthesizer (Zero External Audio Files)
   ========================================================================== */

window.EE_AUDIO = (function () {
  let ctx = null;
  let musicGain = null;
  let sfxGain = null;
  let bgmTimer = null;
  let bgmStep = 0;
  let isDucked = false;

  function ensure() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      ctx = new AudioCtx();
      musicGain = ctx.createGain();
      sfxGain = ctx.createGain();
      musicGain.connect(ctx.destination);
      sfxGain.connect(ctx.destination);
      syncVolumes();
      startBgmLoop();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return true;
  }

  function syncVolumes() {
    if (!ctx || !musicGain || !sfxGain) return;
    const st = EE_STORE.get();
    const muted = st ? st.muted : false;
    const mv = muted ? 0 : (st ? st.musicVol : 0.45) * (isDucked ? 0.45 : 1.0);
    const sv = muted ? 0 : (st ? st.sfxVol : 0.75);
    musicGain.gain.setTargetAtTime(mv * 0.28, ctx.currentTime, 0.04);
    sfxGain.gain.setTargetAtTime(sv * 0.45, ctx.currentTime, 0.02);
  }

  function setDucked(flag) {
    isDucked = flag;
    syncVolumes();
  }

  function tone(freqStart, freqEnd, dur, type, vol, target) {
    if (!ensure()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol || 0.3, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(target || sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  function noiseBurst(dur, filterFreq, vol) {
    if (!ensure()) return;
    const now = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 1400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol || 0.25, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(sfxGain);
    src.start(now);
  }

  function startBgmLoop() {
    if (bgmTimer) return;
    // Gentle warm lo-fi study chord progression (C - Am - F - G)
    const chords = [
      [261.63, 329.63, 392.00],
      [220.00, 261.63, 329.63],
      [174.61, 220.00, 261.63],
      [196.00, 246.94, 293.66]
    ];
    bgmTimer = setInterval(() => {
      if (!ctx || ctx.state !== 'running') return;
      const chord = chords[bgmStep % chords.length];
      bgmStep++;
      chord.forEach((f, idx) => {
        setTimeout(() => {
          if (ctx && ctx.state === 'running') {
            tone(f, f, 1.45, 'triangle', 0.14, musicGain);
          }
        }, idx * 70);
      });
    }, 1800);
  }

  function playClick()    { noiseBurst(0.025, 1900, 0.22); tone(540, 680, 0.04, 'sine', 0.15); }
  function playSummon()   { tone(340, 620, 0.11, 'triangle', 0.30); }
  function playHit()      { tone(180, 95, 0.07, 'square', 0.16); }
  function playRanged()   { tone(720, 420, 0.09, 'sine', 0.15); }
  function playPaperRip() { noiseBurst(0.11, 2800, 0.28); tone(300, 140, 0.09, 'sawtooth', 0.12); }
  function playCoin() {
    const jitter = 0.92 + Math.random() * 0.16;
    tone(880 * jitter, 1320 * jitter, 0.095, 'sine', 0.24);
  }
  function playUpgrade() {
    tone(440, 587, 0.10, 'triangle', 0.28);
    setTimeout(() => tone(587, 880, 0.14, 'triangle', 0.28), 75);
  }
  function playSkill() {
    noiseBurst(0.16, 900, 0.26);
    tone(260, 780, 0.22, 'sawtooth', 0.22);
  }
  function playGacha(rarity) {
    const base = rarity === 'legendary' ? 659 : rarity === 'epic' ? 587 : rarity === 'rare' ? 523 : 440;
    tone(base, base * 1.25, 0.14, 'triangle', 0.32);
    setTimeout(() => tone(base * 1.25, base * 1.5, 0.22, 'sine', 0.34), 100);
  }
  function playVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      setTimeout(() => tone(n, n, 0.22, 'triangle', 0.32), i * 110);
    });
  }
  function playDefeat() {
    [392.0, 349.23, 293.66].forEach((n, i) => {
      setTimeout(() => tone(n, n * 0.96, 0.26, 'sawtooth', 0.20), i * 140);
    });
  }

  return {
    ensure, syncVolumes, setDucked,
    playClick, playSummon, playHit, playRanged, playPaperRip,
    playCoin, playUpgrade, playSkill, playGacha, playVictory, playDefeat
  };
})();
