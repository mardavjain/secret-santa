/* Cheerful Web Audio API music-box "Jingle Bells" (G major) + synthesized Christmas foley */
(function () {
  'use strict';

  var STORAGE_KEY = 'secret_santa_muted_v1';
  var BASE_MUSIC_VOL = 0.17;

  var ctx = null;
  var masterGain = null;
  var musicGain = null;
  var sfxGain = null;
  var noiseBuffer = null;

  var isUnlocked = false;
  var isMuted = readSavedMute();
  var isTabHidden = Boolean(document.hidden);
  var loopTimer = null;
  var musicStarted = false;
  var nextLoopStart = 0;
  var eventIdx = 0;
  var listeners = [];

  var BEAT = 0.38;
  var TOTAL_BEATS = 64;
  var EVENTS = buildJingleBells();

  function buildJingleBells() {
    var m = [];
    function n(b, midi, dur, vel) { m.push([b, midi, dur, vel]); }
    n(0, 71, 1, 0.85); n(1, 71, 1, 0.8); n(2, 71, 2, 0.88);
    n(4, 71, 1, 0.85); n(5, 71, 1, 0.8); n(6, 71, 2, 0.88);
    n(8, 71, 1, 0.86); n(9, 74, 1, 0.88); n(10, 67, 1.5, 0.82); n(11.5, 69, 0.5, 0.72);
    n(12, 71, 3.5, 0.9);
    n(16, 72, 1, 0.84); n(17, 72, 1, 0.8); n(18, 72, 1.5, 0.86); n(19.5, 72, 0.5, 0.72);
    n(20, 72, 1, 0.8); n(21, 71, 1, 0.82); n(22, 71, 1, 0.8); n(23, 71, 0.5, 0.7); n(23.5, 71, 0.5, 0.7);
    n(24, 71, 1, 0.84); n(25, 69, 1, 0.8); n(26, 69, 1, 0.82); n(27, 71, 1, 0.84);
    n(28, 69, 2, 0.86); n(30, 74, 2, 0.88);
    n(32, 71, 1, 0.85); n(33, 71, 1, 0.8); n(34, 71, 2, 0.88);
    n(36, 71, 1, 0.85); n(37, 71, 1, 0.8); n(38, 71, 2, 0.88);
    n(40, 71, 1, 0.86); n(41, 74, 1, 0.88); n(42, 67, 1.5, 0.82); n(43.5, 69, 0.5, 0.72);
    n(44, 71, 3.5, 0.9);
    n(48, 72, 1, 0.84); n(49, 72, 1, 0.8); n(50, 72, 1.5, 0.86); n(51.5, 72, 0.5, 0.72);
    n(52, 72, 1, 0.8); n(53, 71, 1, 0.82); n(54, 71, 1, 0.8); n(55, 71, 0.5, 0.7); n(55.5, 71, 0.5, 0.7);
    n(56, 74, 1, 0.88); n(57, 74, 1, 0.84); n(58, 72, 1, 0.84); n(59, 69, 1, 0.8);
    n(60, 67, 3.6, 0.9);

    var G = [55, 59, 62], C = [60, 64, 67], D = [57, 62, 66];
    var bars = [G, G, G, G, C, G, D, D, G, G, G, G, C, G, D, G];
    for (var i = 0; i < bars.length; i++) {
      var b = i * 4;
      var ch = bars[i];
      n(b, ch[0], 1.6, 0.24);
      n(b + 1, ch[1], 1.0, 0.14);
      n(b + 2, ch[2], 1.4, 0.18);
      n(b + 3, ch[1], 1.0, 0.12);
    }
    m.sort(function (a, b) { return a[0] - b[0]; });
    return m;
  }

  function readSavedMute() {
    try { return window.localStorage.getItem(STORAGE_KEY) === '1'; } catch (e) { return false; }
  }

  function saveMute(val) {
    try { window.localStorage.setItem(STORAGE_KEY, val ? '1' : '0'); } catch (e) {}
  }

  function freq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function ensureContext() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = (isMuted || isTabHidden) ? 0 : 1;
      masterGain.connect(ctx.destination);

      musicGain = ctx.createGain();
      musicGain.gain.value = BASE_MUSIC_VOL;
      musicGain.connect(masterGain);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.42;
      sfxGain.connect(masterGain);

      // Shared 1.2s white noise buffer reused by all foley bursts
      var len = Math.floor(ctx.sampleRate * 1.2);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = noiseBuffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return true;
    } catch (e) {
      ctx = null;
      return false;
    }
  }

  function canPlaySfx() {
    return Boolean(isUnlocked && !isMuted && !isTabHidden && ctx && ctx.state !== 'closed');
  }

  function resume() {
    if (!ctx || ctx.state !== 'suspended') return;
    try {
      var p = ctx.resume();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (e) {}
  }

  function rampGain(node, target, sec) {
    if (!ctx || !node) return;
    try {
      var now = ctx.currentTime;
      node.gain.cancelScheduledValues(now);
      node.gain.setValueAtTime(node.gain.value, now);
      node.gain.linearRampToValueAtTime(target, now + Math.max(0.02, sec));
    } catch (e) {}
  }

  function playNote(time, midi, durBeats, vel, bus, sparkle) {
    var f = freq(midi);
    var decay = Math.max(0.35, durBeats * BEAT * 1.45);
    var osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, time);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.32 * vel, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    osc.connect(g);
    g.connect(bus);
    osc.start(time);
    osc.stop(time + decay + 0.04);

    if (sparkle) {
      var osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(f * 2, time);
      var g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0001, time);
      g2.gain.linearRampToValueAtTime(0.065 * vel, time + 0.004);
      g2.gain.exponentialRampToValueAtTime(0.0001, time + decay * 0.45);
      osc2.connect(g2);
      g2.connect(bus);
      osc2.start(time);
      osc2.stop(time + decay * 0.5 + 0.04);
    }
  }

  function playFilteredNoise(startTime, dur, fStart, fEnd, q, type, peakGain) {
    if (!noiseBuffer) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    var flt = ctx.createBiquadFilter();
    flt.type = type || 'bandpass';
    flt.Q.setValueAtTime(q || 1.2, startTime);
    flt.frequency.setValueAtTime(fStart, startTime);
    if (fEnd && fEnd !== fStart) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), startTime + dur);
    }

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.025, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    src.connect(flt);
    flt.connect(g);
    g.connect(sfxGain);
    src.start(startTime, Math.random() * 0.4, dur + 0.04);
  }

  function playBellPartial(startTime, f, dur, peak) {
    var osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, startTime);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(peak, startTime + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  function pump() {
    if (!ctx || !musicStarted || isMuted || isTabHidden) return;
    var now = ctx.currentTime;
    if (nextLoopStart + TOTAL_BEATS * BEAT < now) {
      nextLoopStart = now + 0.15;
      eventIdx = 0;
    }
    while (true) {
      var ev = EVENTS[eventIdx];
      var t = nextLoopStart + ev[0] * BEAT;
      if (t > now + 0.7) break;
      if (t >= now - 0.03) playNote(Math.max(t, now + 0.01), ev[1], ev[2], ev[3], musicGain, ev[1] >= 67);
      eventIdx++;
      if (eventIdx >= EVENTS.length) {
        eventIdx = 0;
        nextLoopStart += TOTAL_BEATS * BEAT;
      }
    }
  }

  function startMusic() {
    if (musicStarted || !ctx || isMuted || isTabHidden) return;
    musicStarted = true;
    nextLoopStart = ctx.currentTime + 0.25;
    eventIdx = 0;
    pump();
    loopTimer = window.setInterval(pump, 160);
  }

  function stopMusic() {
    musicStarted = false;
    if (loopTimer !== null) {
      window.clearInterval(loopTimer);
      loopTimer = null;
    }
  }

  document.addEventListener('visibilitychange', function () {
    isTabHidden = Boolean(document.hidden);
    if (!ctx) return;
    if (isTabHidden) {
      rampGain(masterGain, 0, 0.2);
      stopMusic();
    } else if (!isMuted && isUnlocked) {
      resume();
      rampGain(masterGain, 1, 0.35);
      startMusic();
    }
  });

  window.SantaAudio = {
    isMuted: function () { return isMuted; },
    onChange: function (fn) { if (typeof fn === 'function') listeners.push(fn); },
    unlock: function () {
      isUnlocked = true;
      if (!ensureContext()) return;
      resume();
      if (!isMuted && !isTabHidden) {
        rampGain(masterGain, 1, 0.25);
        startMusic();
      }
    },
    toggleMute: function () {
      isMuted = !isMuted;
      saveMute(isMuted);
      if (!isMuted) {
        isUnlocked = true;
        if (ensureContext()) {
          resume();
          rampGain(masterGain, 1, 0.22);
          startMusic();
        }
      } else {
        rampGain(masterGain, 0, 0.18);
        stopMusic();
      }
      for (var i = 0; i < listeners.length; i++) {
        try { listeners[i](isMuted); } catch (e) {}
      }
      return isMuted;
    },
    duckMusic: function (ducked, sec) {
      if (!ctx || !musicGain) return;
      rampGain(musicGain, ducked ? 0.065 : BASE_MUSIC_VOL, sec || 0.45);
    },
    // Sparkling metallic sleigh bells rhythm
    playSleighBells: function () {
      if (!canPlaySfx()) return;
      try {
        resume();
        var now = ctx.currentTime;
        var hits = [0, 0.17, 0.34, 0.56, 0.72, 0.94];
        for (var i = 0; i < hits.length; i++) {
          var t = now + hits[i];
          var amp = i % 3 === 0 ? 0.12 : 0.08;
          playFilteredNoise(t, 0.12, 6200, 4800, 3.5, 'bandpass', amp);
          playBellPartial(t, 3420 + (i % 3) * 290, 0.18, amp * 0.65);
          playBellPartial(t, 5180 + (i % 2) * 340, 0.14, amp * 0.45);
        }
      } catch (e) {}
    },
    // Soft snowy pillow thump on gift landing
    playLanding: function () {
      if (!canPlaySfx()) return;
      try {
        resume();
        var now = ctx.currentTime;
        var osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(118, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.32, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        osc.connect(g);
        g.connect(sfxGain);
        osc.start(now);
        osc.stop(now + 0.25);
        playFilteredNoise(now, 0.22, 640, 220, 0.8, 'lowpass', 0.16);
      } catch (e) {}
    },
    // Silky satin ribbon pull + gentle twin chime
    playUntie: function () {
      if (!canPlaySfx()) return;
      try {
        resume();
        var now = ctx.currentTime;
        playFilteredNoise(now, 0.26, 950, 3400, 1.8, 'bandpass', 0.2);
        playNote(now + 0.04, 74, 1.4, 0.34, sfxGain, true);
        playNote(now + 0.11, 79, 1.8, 0.38, sfxGain, true);
      } catch (e) {}
    },
    // Half-second rising magical shimmer for Tap 2 anticipation
    playShimmer: function () {
      if (!canPlaySfx()) return;
      try {
        resume();
        var now = ctx.currentTime;
        var arp = [67, 71, 74, 79, 83, 86, 91];
        for (var i = 0; i < arp.length; i++) {
          playNote(now + i * 0.062, arp[i], 1.2, 0.18 + i * 0.025, sfxGain, true);
        }
        playFilteredNoise(now, 0.48, 800, 5200, 2.6, 'bandpass', 0.11);
      } catch (e) {}
    },
    // Big sparkling Gmaj9 reveal chord burst
    playOpen: function () {
      if (!canPlaySfx()) return;
      try {
        resume();
        var now = ctx.currentTime;
        // Soft warm pop impulse
        playFilteredNoise(now, 0.24, 1800, 5200, 1.0, 'bandpass', 0.22);
        var chord = [67, 71, 74, 78, 79, 83, 86, 91];
        for (var i = 0; i < chord.length; i++) {
          playNote(now + i * 0.028, chord[i], 4.2, 0.34 - (i > 4 ? 0.06 : 0), sfxGain, true);
        }
        // Cascading high fairy chimes
        var twinkles = [95, 98, 91, 95, 103];
        for (var j = 0; j < twinkles.length; j++) {
          playBellPartial(now + 0.18 + j * 0.08, freq(twinkles[j]), 0.65, 0.09);
        }
      } catch (e) {}
    },
    // Wax seal crack + crisp paper slide + cheerful triad
    playEnvelope: function () {
      if (!canPlaySfx()) return;
      try {
        resume();
        var now = ctx.currentTime;
        // Tiny wax seal crack transient
        playFilteredNoise(now, 0.045, 2900, 1600, 2.5, 'bandpass', 0.28);
        // Warm paper slide swoosh
        playFilteredNoise(now + 0.09, 0.32, 1300, 2400, 1.1, 'bandpass', 0.16);
        playNote(now + 0.14, 74, 1.8, 0.26, sfxGain, true);
        playNote(now + 0.20, 78, 1.8, 0.28, sfxGain, true);
        playNote(now + 0.27, 81, 2.4, 0.32, sfxGain, true);
      } catch (e) {}
    },
    // Mechanical gold padlock click-clack + bright celebratory chord
    playLock: function () {
      if (!canPlaySfx()) return;
      try {
        resume();
        var now = ctx.currentTime;
        // Crisp double latch snap
        playFilteredNoise(now, 0.032, 2400, 900, 3.2, 'bandpass', 0.34);
        playBellPartial(now, 1620, 0.09, 0.16);
        playFilteredNoise(now + 0.075, 0.045, 3100, 1100, 3.8, 'bandpass', 0.38);
        playBellPartial(now + 0.075, 2140, 0.14, 0.18);
        // Joyful locked chime
        playNote(now + 0.13, 67, 2.6, 0.3, sfxGain, true);
        playNote(now + 0.19, 71, 2.6, 0.3, sfxGain, true);
        playNote(now + 0.25, 74, 2.8, 0.32, sfxGain, true);
        playNote(now + 0.32, 79, 3.6, 0.36, sfxGain, true);
      } catch (e) {}
    },
    // Soft distant celebratory firework pop + crackle
    playFirework: function () {
      if (!canPlaySfx()) return;
      try {
        resume();
        var now = ctx.currentTime;
        var osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.19);
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.22, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        osc.connect(g);
        g.connect(sfxGain);
        osc.start(now);
        osc.stop(now + 0.24);
        playFilteredNoise(now + 0.03, 0.24, 3800, 6200, 1.5, 'highpass', 0.09);
      } catch (e) {}
    },
    // Gentle twinkling pop for lights/letters
    playPop: function (pitchOffset) {
      if (!canPlaySfx()) return;
      try {
        resume();
        var now = ctx.currentTime;
        playBellPartial(now, freq(86 + (pitchOffset || 0)), 0.22, 0.07);
      } catch (e) {}
    },
    // Soft cheerful pick tick
    playSelect: function () {
      if (!canPlaySfx()) return;
      try {
        resume();
        playNote(ctx.currentTime, 79, 0.9, 0.2, sfxGain, false);
      } catch (e) {}
    }
  };
})();
