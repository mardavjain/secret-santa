/* Cheerful Web Audio API music-box version of traditional "Jingle Bells" (G major) */
(function () {
  'use strict';

  var STORAGE_KEY = 'secret_santa_muted_v1';
  var ctx = null;
  var masterGain = null;
  var musicGain = null;
  var sfxGain = null;

  var isUnlocked = false;
  var isMuted = readSavedMute();
  var isTabHidden = Boolean(document.hidden);
  var loopTimer = null;
  var musicStarted = false;
  var nextLoopStart = 0;
  var eventIdx = 0;
  var listeners = [];

  var BEAT = 0.38; // light, cheerful music-box bounce (~158 BPM eighth-feel)
  var TOTAL_BEATS = 64; // 16 bars * 4 beats = ~24.3s smooth chorus loop
  var EVENTS = buildJingleBells();

  function buildJingleBells() {
    var m = [];
    function n(b, midi, dur, vel) { m.push([b, midi, dur, vel]); }
    // Traditional "Jingle Bells" chorus in G major (B4=71, C5=72, D5=74, E5=76, G4=67, A4=69)
    // "Jin-gle bells, jin-gle bells, jin-gle all the way!"
    n(0, 71, 1, 0.85); n(1, 71, 1, 0.8); n(2, 71, 2, 0.88);
    n(4, 71, 1, 0.85); n(5, 71, 1, 0.8); n(6, 71, 2, 0.88);
    n(8, 71, 1, 0.86); n(9, 74, 1, 0.88); n(10, 67, 1.5, 0.82); n(11.5, 69, 0.5, 0.72);
    n(12, 71, 3.5, 0.9);
    // "Oh what fun it is to ride in a one-horse o-pen sleigh, hey!"
    n(16, 72, 1, 0.84); n(17, 72, 1, 0.8); n(18, 72, 1.5, 0.86); n(19.5, 72, 0.5, 0.72);
    n(20, 72, 1, 0.8); n(21, 71, 1, 0.82); n(22, 71, 1, 0.8); n(23, 71, 0.5, 0.7); n(23.5, 71, 0.5, 0.7);
    n(24, 71, 1, 0.84); n(25, 69, 1, 0.8); n(26, 69, 1, 0.82); n(27, 71, 1, 0.84);
    n(28, 69, 2, 0.86); n(30, 74, 2, 0.88);
    // Repeat with joyful ending
    n(32, 71, 1, 0.85); n(33, 71, 1, 0.8); n(34, 71, 2, 0.88);
    n(36, 71, 1, 0.85); n(37, 71, 1, 0.8); n(38, 71, 2, 0.88);
    n(40, 71, 1, 0.86); n(41, 74, 1, 0.88); n(42, 67, 1.5, 0.82); n(43.5, 69, 0.5, 0.72);
    n(44, 71, 3.5, 0.9);
    n(48, 72, 1, 0.84); n(49, 72, 1, 0.8); n(50, 72, 1.5, 0.86); n(51.5, 72, 0.5, 0.72);
    n(52, 72, 1, 0.8); n(53, 71, 1, 0.82); n(54, 71, 1, 0.8); n(55, 71, 0.5, 0.7); n(55.5, 71, 0.5, 0.7);
    n(56, 74, 1, 0.88); n(57, 74, 1, 0.84); n(58, 72, 1, 0.84); n(59, 69, 1, 0.8);
    n(60, 67, 3.6, 0.9);

    // Light twinkling sleigh-bell bass accompaniment (soft G, C, D7)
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
      musicGain.gain.value = 0.17; // soft, low background volume
      musicGain.connect(masterGain);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.38;
      sfxGain.connect(masterGain);
      return true;
    } catch (e) {
      ctx = null;
      return false;
    }
  }

  function resume() {
    if (!ctx || ctx.state !== 'suspended') return;
    try {
      var p = ctx.resume();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (e) {}
  }

  function ramp(target, sec) {
    if (!ctx || !masterGain) return;
    try {
      var now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(target, now + sec);
    } catch (e) {}
  }

  function playNote(time, midi, durBeats, vel, bus, sparkle) {
    var f = freq(midi);
    var decay = Math.max(0.45, durBeats * BEAT * 1.45);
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
      g2.gain.linearRampToValueAtTime(0.06 * vel, time + 0.004);
      g2.gain.exponentialRampToValueAtTime(0.0001, time + decay * 0.45);
      osc2.connect(g2);
      g2.connect(bus);
      osc2.start(time);
      osc2.stop(time + decay * 0.5 + 0.04);
    }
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

  function playChime(notes, step) {
    if (!isUnlocked || isMuted || isTabHidden || !ctx) return;
    try {
      resume();
      var now = ctx.currentTime;
      for (var i = 0; i < notes.length; i++) {
        playNote(now + i * (step || 0.06), notes[i], 2.2, 0.34, sfxGain, true);
      }
    } catch (e) {}
  }

  document.addEventListener('visibilitychange', function () {
    isTabHidden = Boolean(document.hidden);
    if (!ctx) return;
    if (isTabHidden) {
      ramp(0, 0.2);
      stopMusic();
    } else if (!isMuted && isUnlocked) {
      resume();
      ramp(1, 0.35);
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
        ramp(1, 0.25);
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
          ramp(1, 0.22);
          startMusic();
        }
      } else {
        ramp(0, 0.18);
        stopMusic();
      }
      for (var i = 0; i < listeners.length; i++) {
        try { listeners[i](isMuted); } catch (e) {}
      }
      return isMuted;
    },
    playUntie: function () { playChime([71, 74], 0.055); },
    playOpen: function () { playChime([67, 71, 74, 79, 83], 0.065); },
    playLock: function () { playChime([67, 74, 79], 0.075); },
    playEnvelope: function () { playChime([74, 78, 81], 0.05); }
  };
})();
