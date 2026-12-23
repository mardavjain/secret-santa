(function () {
  'use strict';

  // ALL CAPS demo fixtures to prove Title Case display + unchanged raw payload sent to server
  var DEMO_PARTICIPANTS = [
    'BEN CARTER',
    'JORDAN LEE',
    'LIAM BROOKS',
    'PRIYA NAIR',
    'SAMIRA PATEL',
    'TESSA KIM'
  ];

  var DEMO_STATES = {
    ready: {
      ok: true,
      name: 'MAYA',
      wish: 'Wishing you cozy mornings, warm laughter, and a bright new year ahead!',
      clue: 'This person always arrives with a reusable coffee mug and has a tiny cactus on their desk.',
      clueReady: true,
      guess: '',
      lockedAt: '',
      participants: DEMO_PARTICIPANTS
    },
    pending: {
      ok: true,
      name: 'MAYA',
      wish: 'So glad to work with you! Wishing you a relaxed, cheerful, and magical holiday season.',
      clue: '',
      clueReady: false,
      guess: '',
      lockedAt: '',
      participants: DEMO_PARTICIPANTS
    },
    locked: {
      ok: true,
      name: 'MAYA',
      wish: 'May your coffee stay warm, your inbox stay quiet, and your holidays be joyful!',
      clue: 'This person always arrives with a reusable coffee mug and has a tiny cactus on their desk.',
      clueReady: true,
      guess: 'PRIYA NAIR',
      lockedAt: '2026-12-23T09:10:00.000Z',
      participants: DEMO_PARTICIPANTS
    },
    invalid: {
      ok: false,
      error: 'INVALID_TOKEN',
      message: 'We could not find a gift for this link. Please double-check the QR code on your gift.'
    },
    error: {
      ok: false,
      error: 'NETWORK_ERROR',
      message: 'We could not reach the gift list right now. Please check your internet connection and try again.'
    }
  };

  // 20 original, warm, office-friendly extra wishes for the hidden snow globe
  var SNOW_GLOBE_WISHES = [
    'May your favorite mug always be clean and waiting on the quietest morning of the week.',
    'Here is to slow breakfasts, a book you cannot put down, and unhurried afternoons ahead.',
    'May every biscuit stay crisp, every parcel arrive early, and every green light catch you smoothly.',
    'Wishing you good tea, warm laughter around the table, and a playlist that fits the mood instantly.',
    'May the winter evenings feel peaceful and ask nothing urgent of you at all.',
    'Thank you for bringing steadiness and kindness into ordinary days all year long.',
    'Here is to stepping outside into crisp air and smiling at something wonderfully small.',
    'May your holiday leftovers taste even better the next day, with zero washing-up waiting behind.',
    'Wishing you cozy socks, soft lamplight, and an alarm clock that gets a well-earned break.',
    'May every thoughtful favor you offer quietly find its way right back to your doorstep.',
    'Here is to easy conversations that wander delightfully off topic and last a little longer.',
    'May your December bring at least one surprisingly great film and one completely peaceful evening.',
    'Wishing you fresh notebooks, bright skies, and tiny adventures waiting around familiar corners.',
    'May the wrapping tape cooperate cleanly and the scissors stay exactly where you left them.',
    'Here is to saving the corner slice of cake and letting the hurry wait until January.',
    'May the neighborhood lights catch your eye right when you need a gentle lift.',
    'Wishing you restful weekends, clear horizons, and songs worth replaying into the spring.',
    'May every soup taste rich, every scarf feel soft, and every evening feel unhurriedly yours.',
    'Here is to cheerful detours, warm bread, and stories worth telling twice with friends.',
    'Wishing you a calm turn of the year and small bright moments that catch you smiling.'
  ];

  // Compact inline Santa hat SVG used ONLY on the selected option button
  var SANTA_HAT_SVG =
    '<svg viewBox="0 0 28 24" width="24" height="20" aria-hidden="true">' +
    '<path d="M4,16 C5,4 17,1 24,10 L19,11 C15,7 10,8 8,16 Z" fill="#D62839"/>' +
    '<path d="M3,15 C8,13 18,13 21,15 C22,18 20,20 17,20 L5,20 C2,20 1,17 3,15 Z" fill="#FFFFFF"/>' +
    '<circle cx="24" cy="12" r="3.4" fill="#FFFFFF"/>' +
    '</svg>';

  /* ------------------------------------------------------------------------ */
  /*  Title-case formatter (display only — server always receives raw string) */
  /* ------------------------------------------------------------------------ */

  function hasNonLatin(str) {
    return /[^\u0000-\u024F\u1E00-\u1EFF\u2000-\u206F]/.test(str);
  }

  function toTitleCaseDisplay(raw) {
    var str = String(raw || '').trim();
    if (!str || hasNonLatin(str)) return str;
    return str
      .toLowerCase()
      .replace(/(^|[\s\-'(])([a-z])/g, function (_, sep, ch) {
        return sep + ch.toUpperCase();
      });
  }

  function longestWord(str) {
    var parts = String(str || '').trim().split(/\s+/);
    var max = 0;
    for (var i = 0; i < parts.length; i++) if (parts[i].length > max) max = parts[i].length;
    return max;
  }

  /* ------------------------------------------------------------------------ */
  /*  DOM                                                                     */
  /* ------------------------------------------------------------------------ */

  var bodyEl = document.body;
  var worldStage = document.getElementById('world-stage');
  var layerSky = document.getElementById('layer-sky');
  var layerMountains = document.getElementById('layer-mountains');
  var layerForest = document.getElementById('layer-forest');
  var layerVillage = document.getElementById('layer-village');
  var layerFg = document.getElementById('layer-fg');
  var hillsWrap = document.getElementById('hills-wrap');
  var snowLightWash = document.getElementById('snow-light-wash');

  var garlandWrap = document.getElementById('garland-wrap');
  var garlandLights = Array.prototype.slice.call(document.querySelectorAll('#garland-lights .g-light'));

  var sleighActor = document.getElementById('sleigh-actor');
  var parachuteDrop = document.getElementById('parachute-drop');
  var chuteCanopy = document.getElementById('chute-canopy');
  var fxCanvas = document.getElementById('fx-canvas');
  var cinematicDim = document.getElementById('cinematic-dim');
  var revealBanner = document.getElementById('reveal-banner');
  var rbName = document.getElementById('rb-name');
  var introSkipBtn = document.getElementById('intro-skip-btn');

  var demoBar = document.getElementById('demo-bar');
  var demoPills = Array.prototype.slice.call(document.querySelectorAll('.demo-pill'));
  var muteBtn = document.getElementById('mute-btn');

  var views = {
    loading: document.getElementById('view-loading'),
    gift: document.getElementById('view-gift'),
    revealed: document.getElementById('view-revealed'),
    message: document.getElementById('view-message')
  };
  var loadingPill = document.getElementById('loading-pill');

  var giftForEl = document.getElementById('gift-for');
  var giftViewport = document.getElementById('gift-viewport');
  var peekingSanta = document.getElementById('peeking-santa');
  var giftScene = document.getElementById('gift-scene');
  var giftRig = document.getElementById('gift-rig');
  var tapHint = document.getElementById('tap-hint');

  var greetingTitle = document.getElementById('greeting-title');
  var wishText = document.getElementById('wish-text');
  var clueReadyWrap = document.getElementById('clue-ready-wrap');
  var envelopeShell = document.getElementById('envelope-shell');
  var envLetter = document.getElementById('env-letter');
  var envelopeBtn = document.getElementById('envelope-btn');
  var clueText = document.getElementById('clue-text');
  var cluePending = document.getElementById('clue-pending');
  var checkClueBtn = document.getElementById('check-clue-btn');

  var guessCard = document.getElementById('guess-card');
  var guessSearch = document.getElementById('guess-search');
  var searchClearBtn = document.getElementById('search-clear-btn');
  var guessListbox = document.getElementById('guess-listbox');
  var guessEmpty = document.getElementById('guess-empty');
  var selectedReadout = document.getElementById('selected-readout');
  var selectedNameEl = document.getElementById('selected-name');
  var guessError = document.getElementById('guess-error');
  var lockAnswerBtn = document.getElementById('lock-answer-btn');

  var lockedCard = document.getElementById('locked-card');
  var lockedMessage = document.getElementById('locked-message');
  var lockedName = document.getElementById('locked-name');
  var goldPadlock = document.getElementById('gold-padlock');

  var miniGlobeBtn = document.getElementById('mini-globe-btn');
  var globeModal = document.getElementById('globe-modal');
  var bigGlobeStage = document.getElementById('big-globe-stage');
  var bigGlobe = document.getElementById('big-globe');
  var globeSnowField = document.getElementById('globe-snow-field');
  var globeWishText = document.getElementById('globe-wish-text');
  var globeCloseBtn = document.getElementById('globe-close-btn');

  var messageTitle = document.getElementById('message-title');
  var messageBody = document.getElementById('message-body');
  var retryBtn = document.getElementById('retry-btn');

  var confirmModal = document.getElementById('confirm-modal');
  var confirmName = document.getElementById('confirm-name');
  var confirmCancelBtn = document.getElementById('confirm-cancel-btn');
  var confirmLockBtn = document.getElementById('confirm-lock-btn');
  var saveError = document.getElementById('save-error');

  /* ------------------------------------------------------------------------ */
  /*  State                                                                   */
  /* ------------------------------------------------------------------------ */

  var params = new URLSearchParams(window.location.search);
  var isDemo = params.get('demo') === '1';
  var token = (params.get('id') || '').trim();
  var apiUrl = (typeof window.SECRET_SANTA_API_URL === 'string') ? window.SECRET_SANTA_API_URL.trim() : '';
  var forceIntro = params.get('intro') === '1';
  var forceSkipIntro = params.get('skip') === '1';

  var currentDemoState = normalizeDemoState(params.get('state'));
  var demoLockedGuess = '';
  var demoSimulateLostOnce = params.get('state') === 'save-lost';

  var currentPerson = null;
  var tapStep = 0; // 0 = wrapped, 1 = untied/gap glowing, 2 = bursting/opening
  var openTimers = [];
  var introTimers = [];
  var isLowPerf = false;
  var isIntroActive = false;
  var introPhase = 'idle'; // 'idle' | 'flying' | 'dropping' | 'done'
  var introDropStarted = false;
  var introFinishedOnce = false;
  var hasPlayedInitialIntro = false;

  // Store RAW participant strings so POST always sends exact original casing
  var sortedParticipants = [];
  var filteredParticipants = [];
  var selectedRawGuess = '';
  var activeOptionIdx = -1;
  var pendingRawGuess = '';
  var isSaving = false;
  var lastFocusedBeforeModal = null;

  // Smooth parallax & 3D gift orientation
  var pointerX = 0;
  var pointerY = 0;
  var smoothPX = 0;
  var smoothPY = 0;
  var pointerClientX = -999;
  var pointerClientY = -999;
  var rigRotX = -24;
  var rigRotY = -30;
  var targetRotX = -24;
  var targetRotY = -30;
  var isPointerDown = false;
  var pointerStart = { x: 0, y: 0 };
  var draggedBeyondTap = false;

  // Sleigh flight controller
  var sleighState = { active: false, t: 0, dur: 2.35, mode: 'intro', nextIdleIn: 22 };
  var parachuteState = { active: false, t: 0, dur: 0.92, startX: 0, startY: 0, endY: 0 };
  var shootingStar = { active: false, x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 0, nextIn: 5.5 };
  var leakAccum = 0;
  var trailAccum = 0;

  // Snow globe modal state
  var globeDeck = [];
  var lastGlobeWish = '';
  var globeSim = null;

  // Single Canvas FX Engine (STRICT MAX 120 REUSABLE PARTICLES)
  var POOL_MAX = 120;
  var fxCtx = null;
  var fxW = 0;
  var fxH = 0;
  var fxDpr = 1;
  var bokehSprite = null;
  var particles = [];
  var snowTarget = 42;

  var mainRaf = null;
  var lastFrameTs = 0;
  var elapsedSec = 0;
  var fpsAccum = 0;
  var fpsFrames = 0;
  var fpsCheckDone = false;

  var reducedMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var audio = window.SantaAudio || {
    isMuted: function () { return true; },
    onChange: function () {},
    unlock: function () {},
    toggleMute: function () { return true; },
    duckMusic: function () {},
    playSleighBells: function () {},
    playLanding: function () {},
    playUntie: function () {},
    playShimmer: function () {},
    playOpen: function () {},
    playEnvelope: function () {},
    playLock: function () {},
    playFirework: function () {},
    playPop: function () {},
    playSelect: function () {}
  };

  /* ------------------------------------------------------------------------ */
  /*  Init                                                                    */
  /* ------------------------------------------------------------------------ */

  initMute();
  initCanvasEngine();
  initScrollReveal();
  initSnowGlobeModal();
  bindEvents();
  positionGarlandForDemo();
  startMainLoop();

  if (isDemo) {
    demoBar.hidden = false;
    bodyEl.classList.add('has-demo-bar');
    positionGarlandForDemo();
    updateDemoPills();
    loadGift();
  } else if (!token) {
    turnAllLightsOn();
    showMessage('Missing gift link', 'This page opens from the QR code attached to your gift. Please scan your tag with your phone camera.', false);
  } else if (!apiUrl) {
    turnAllLightsOn();
    showMessage('Almost ready', 'The Secret Santa app URL has not been added to config.js yet. Please check back once setup is finished.', true);
  } else {
    loadGift();
  }

  /* ------------------------------------------------------------------------ */
  /*  Single High-DPI Canvas Particle Engine (Fixed Pool: Max 120 Particles)  */
  /* ------------------------------------------------------------------------ */

  function initCanvasEngine() {
    try {
      if (!fxCanvas || !fxCanvas.getContext) return;
      fxCtx = fxCanvas.getContext('2d');
      if (!fxCtx) return;

      // Pre-render soft bokeh snowflake sprite once (zero runtime shadowBlur/filter!)
      bokehSprite = document.createElement('canvas');
      bokehSprite.width = 40;
      bokehSprite.height = 40;
      var bctx = bokehSprite.getContext('2d');
      var grad = bctx.createRadialGradient(20, 20, 1, 20, 20, 19);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.45)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      bctx.fillStyle = grad;
      bctx.fillRect(0, 0, 40, 40);

      for (var i = 0; i < POOL_MAX; i++) {
        particles.push({
          active: false, kind: 'snow-far',
          x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
          size: 2, rot: 0, vrot: 0, age: 0, life: 1,
          phase: 0, sway: 0, color: '#FFFFFF', alpha: 1
        });
      }
      resizeCanvas();
      seedSnowParticles();
    } catch (e) {
      fxCtx = null;
    }
  }

  function resizeCanvas() {
    if (!fxCtx) return;
    try {
      fxW = document.documentElement.clientWidth || window.innerWidth;
      fxH = window.innerHeight;
      fxDpr = Math.min(2, window.devicePixelRatio || 1);
      fxCanvas.width = Math.max(1, Math.floor(fxW * fxDpr));
      fxCanvas.height = Math.max(1, Math.floor(fxH * fxDpr));
      fxCanvas.style.width = fxW + 'px';
      fxCanvas.style.height = fxH + 'px';
      fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
    } catch (e) {}
  }

  function seedSnowParticles() {
    if (!fxCtx || isReducedMotion()) return;
    var count = isLowPerf ? 22 : (fxW < 520 ? 32 : 42);
    snowTarget = count;
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      if (i < count) {
        initSnowSlot(p, i, count, true);
      } else if (p.kind.indexOf('snow-') === 0) {
        p.active = false;
      }
    }
  }

  function initSnowSlot(p, idx, total, randomY) {
    var ratio = idx / Math.max(1, total);
    var kind = ratio < 0.45 ? 'snow-far' : (ratio < 0.8 ? 'snow-mid' : 'snow-near');
    p.active = true;
    p.kind = kind;
    p.x = Math.random() * (fxW + 80) - 40;
    p.y = randomY ? Math.random() * fxH : -24 - Math.random() * 40;
    p.z = 0;
    p.vx = 0;
    p.vz = 0;
    p.age = 0;
    p.life = 999;
    p.phase = Math.random() * Math.PI * 2;
    p.rot = 0;
    p.vrot = 0;
    if (kind === 'snow-far') {
      p.vy = 16 + Math.random() * 14;
      p.size = 1.6 + Math.random() * 1.4;
      p.sway = 8 + Math.random() * 8;
      p.alpha = 0.35 + Math.random() * 0.25;
    } else if (kind === 'snow-mid') {
      p.vy = 32 + Math.random() * 20;
      p.size = 3 + Math.random() * 1.8;
      p.sway = 14 + Math.random() * 10;
      p.alpha = 0.55 + Math.random() * 0.25;
    } else {
      p.vy = 54 + Math.random() * 28;
      p.size = 10 + Math.random() * 8; // soft bokeh foreground flake!
      p.sway = 22 + Math.random() * 14;
      p.alpha = 0.32 + Math.random() * 0.26;
    }
    p.color = '#FFFFFF';
  }

  function acquireFxSlot() {
    // Prefer slots above snowTarget so snow keeps falling smoothly!
    for (var i = snowTarget; i < POOL_MAX; i++) {
      if (!particles[i].active) return particles[i];
    }
    // Recycle oldest non-snow particle if pool full
    var oldest = null;
    for (var j = snowTarget; j < POOL_MAX; j++) {
      if (!oldest || particles[j].age > oldest.age) oldest = particles[j];
    }
    return oldest;
  }

  function clearFxBurstParticles() {
    for (var i = snowTarget; i < POOL_MAX; i++) {
      particles[i].active = false;
    }
  }

  function spawnSparkle(x, y, vx, vy, size, life, color) {
    if (!fxCtx || isReducedMotion()) return;
    var p = acquireFxSlot();
    if (!p) return;
    p.active = true;
    p.kind = 'sparkle';
    p.x = x; p.y = y; p.z = 0;
    p.vx = vx; p.vy = vy; p.vz = 0;
    p.size = size || 5;
    p.rot = Math.random() * Math.PI;
    p.vrot = (Math.random() - 0.5) * 4;
    p.age = 0;
    p.life = life || (0.55 + Math.random() * 0.45);
    p.color = color || '#FFE299';
    p.alpha = 1;
  }

  function spawnSnowPuff(cx, cy) {
    if (!fxCtx || isReducedMotion()) return;
    var n = isLowPerf ? 10 : 20;
    for (var i = 0; i < n; i++) {
      var p = acquireFxSlot();
      if (!p) break;
      var ang = Math.PI + (Math.random() - 0.5) * Math.PI * 1.1; // fan outward & up
      var spd = 48 + Math.random() * 145;
      p.active = true;
      p.kind = 'puff';
      p.x = cx + (Math.random() - 0.5) * 44;
      p.y = cy + (Math.random() - 0.5) * 8;
      p.vx = Math.cos(ang) * spd * (Math.random() < 0.5 ? -1 : 1);
      p.vy = -24 - Math.random() * 90;
      p.size = 10 + Math.random() * 16;
      p.age = 0;
      p.life = 0.55 + Math.random() * 0.45;
      p.color = i % 5 === 0 ? '#FFE8A8' : '#FFFFFF';
      p.alpha = 0.85;
    }
  }

  function spawnOpeningBurst(cx, cy) {
    if (!fxCtx || isReducedMotion()) return;
    var count = isLowPerf ? 36 : 68;
    var cols = ['#D62839', '#FFC94D', '#2E9E5B', '#FFF5D6', '#FF6B79'];
    var kinds = ['star3d', 'bauble3d', 'cane3d', 'ribbon3d'];
    for (var i = 0; i < count; i++) {
      var p = acquireFxSlot();
      if (!p) break;
      var kind = kinds[i % kinds.length];
      var spread = (Math.random() - 0.5) * 2.15;
      p.active = true;
      p.kind = kind;
      p.x = cx + (Math.random() - 0.5) * 40;
      p.y = cy + (Math.random() - 0.5) * 16;
      p.z = (Math.random() - 0.5) * 160;
      p.vx = spread * (160 + Math.random() * 150);
      p.vy = -(220 + Math.random() * 290);
      p.vz = 90 + Math.random() * 260; // fly TOWARD viewer at different depths!
      p.size = kind === 'ribbon3d' ? 14 + Math.random() * 8 : (kind === 'cane3d' ? 14 + Math.random() * 6 : 9 + Math.random() * 7);
      p.rot = Math.random() * Math.PI * 2;
      p.vrot = (Math.random() - 0.5) * 9;
      p.phase = Math.random() * Math.PI * 2;
      p.age = 0;
      p.life = 1.6 + Math.random() * 0.85;
      p.color = cols[i % cols.length];
      p.alpha = 1;
    }
  }

  function spawnFireworkBurst(cx, cy, hueColor) {
    if (!fxCtx || isReducedMotion()) return;
    var n = isLowPerf ? 14 : 22;
    for (var i = 0; i < n; i++) {
      var p = acquireFxSlot();
      if (!p) break;
      var a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
      var spd = 75 + Math.random() * 145;
      p.active = true;
      p.kind = 'fw';
      p.x = cx; p.y = cy; p.z = 0;
      p.vx = Math.cos(a) * spd;
      p.vy = Math.sin(a) * spd;
      p.size = 2.6 + Math.random() * 2.2;
      p.age = 0;
      p.life = 0.72 + Math.random() * 0.45;
      p.color = i % 3 === 0 ? '#FFF6D6' : hueColor;
      p.alpha = 1;
    }
    // Pulse warm golden light across snowy hills!
    if (snowLightWash) {
      snowLightWash.classList.add('is-lit');
      window.setTimeout(function () {
        if (snowLightWash) snowLightWash.classList.remove('is-lit');
      }, 360);
    }
  }

  /* ------------------------------------------------------------------------ */
  /*  Main Time-Based 60fps Loop (Auto-Tunes FPS + Pauses Offscreen)          */
  /* ------------------------------------------------------------------------ */

  function startMainLoop() {
    if (mainRaf !== null || document.hidden || isReducedMotion()) return;
    lastFrameTs = performance.now();
    mainRaf = window.requestAnimationFrame(tick);
  }

  function stopMainLoop() {
    if (mainRaf !== null) {
      window.cancelAnimationFrame(mainRaf);
      mainRaf = null;
    }
  }

  function tick(now) {
    if (document.hidden || isReducedMotion()) {
      mainRaf = null;
      return;
    }
    var dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTs) / 1000));
    lastFrameTs = now;
    elapsedSec += dt;

    // Measure frame rate for the first ~1 second and auto-step down on slow phones
    if (!fpsCheckDone) {
      fpsAccum += dt;
      fpsFrames++;
      if (fpsAccum >= 1.0) {
        fpsCheckDone = true;
        var fps = fpsFrames / fpsAccum;
        if (fps < 38 && !isLowPerf) {
          isLowPerf = true;
          bodyEl.classList.add('is-slow-device');
          seedSnowParticles();
        }
      }
    }

    // Smooth parallax interpolation (GPU translate3d only!)
    var pk = 1 - Math.exp(-5.5 * dt);
    smoothPX += (pointerX - smoothPX) * pk;
    smoothPY += (pointerY - smoothPY) * pk;
    var scrollOff = Math.min(260, window.scrollY || 0);
    if (layerSky) layerSky.style.transform = 'translate3d(' + (smoothPX * -4).toFixed(1) + 'px,' + (smoothPY * -2 + scrollOff * 0.04).toFixed(1) + 'px,0)';
    if (layerMountains) layerMountains.style.transform = 'translate3d(' + (smoothPX * -10).toFixed(1) + 'px,' + (smoothPY * -3.5 + scrollOff * 0.08).toFixed(1) + 'px,0)';
    if (layerForest) layerForest.style.transform = 'translate3d(' + (smoothPX * -18).toFixed(1) + 'px,' + (smoothPY * -5.5 + scrollOff * 0.12).toFixed(1) + 'px,0)';
    if (layerVillage) layerVillage.style.transform = 'translate3d(' + (smoothPX * -26).toFixed(1) + 'px,' + (smoothPY * -8 + scrollOff * 0.16).toFixed(1) + 'px,0)';
    if (layerFg) layerFg.style.transform = 'translate3d(' + (smoothPX * -36).toFixed(1) + 'px,' + (smoothPY * -10 + scrollOff * 0.2).toFixed(1) + 'px,0)';

    // Subtle 3D tilt following pointer on wrapped/untied gift
    if (!views.gift.hidden && tapStep < 2) {
      var idleY = Math.sin(elapsedSec * 0.68) * 4.5;
      var idleX = Math.sin(elapsedSec * 0.46) * 2;
      var rk = 1 - Math.exp(-6.5 * dt);
      rigRotY += ((targetRotY + idleY) - rigRotY) * rk;
      rigRotX += ((targetRotX + idleX) - rigRotX) * rk;
      giftRig.style.transform = 'rotateX(' + rigRotX.toFixed(2) + 'deg) rotateY(' + rigRotY.toFixed(2) + 'deg)';

      // Occasional golden sparkles leaking from under the lid rim!
      if (!isIntroActive && !giftScene.classList.contains('is-delivering')) {
        leakAccum += dt;
        var interval = tapStep === 1 ? 0.09 : 0.48;
        if (leakAccum >= interval) {
          leakAccum = 0;
          var gr = giftScene.getBoundingClientRect();
          if (gr.width > 0) {
            spawnSparkle(
              gr.left + gr.width * (0.28 + Math.random() * 0.44),
              gr.top + gr.height * 0.24,
              (Math.random() - 0.5) * 32,
              -36 - Math.random() * 44,
              tapStep === 1 ? 5.5 + Math.random() * 3.5 : 4 + Math.random() * 2.5,
              0.7 + Math.random() * 0.45,
              Math.random() < 0.35 ? '#FFFFFF' : '#FFE299'
            );
          }
        }
      }
    }

    // Update Sleigh flight across the sky + sparkle trail
    updateSleigh(dt);

    // Update Parachute drop during opening scene
    updateParachute(dt);

    // Draw single canvas layer
    updateAndDrawCanvas(dt);

    mainRaf = window.requestAnimationFrame(tick);
  }

  function updateSleigh(dt) {
    if (!sleighActor) return;
    if (!sleighState.active) {
      if (!isIntroActive && (!views.gift.hidden || !views.revealed.hidden) && !isLowPerf) {
        sleighState.nextIdleIn -= dt;
        if (sleighState.nextIdleIn <= 0) {
          launchSleigh('idle', 6.8);
          sleighState.nextIdleIn = 26 + Math.random() * 8;
        }
      }
      return;
    }

    sleighState.t += dt / sleighState.dur;
    var p = sleighState.t;
    var startX = -340;
    var endX = window.innerWidth + 120;
    var x = startX + (endX - startX) * p;
    var arcY = Math.sin(p * Math.PI) * -28;
    var tilt = Math.cos(p * Math.PI) * -5;
    var alpha = p < 0.06 ? p / 0.06 : (p > 0.92 ? Math.max(0, (1 - p) / 0.08) : 1);

    sleighActor.style.opacity = alpha.toFixed(2);
    sleighActor.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + arcY.toFixed(1) + 'px,0) rotate(' + tilt.toFixed(1) + 'deg)';

    // Leave golden sparkle trail behind sleigh!
    trailAccum += dt;
    if (trailAccum >= (isLowPerf ? 0.07 : 0.032)) {
      trailAccum = 0;
      var sRect = sleighActor.getBoundingClientRect();
      if (sRect.width > 0) {
        spawnSparkle(
          sRect.left + sRect.width * 0.14 + (Math.random() - 0.5) * 14,
          sRect.top + sRect.height * 0.62 + (Math.random() - 0.5) * 14,
          -20 - Math.random() * 35,
          12 + Math.random() * 24,
          3.5 + Math.random() * 3.8,
          0.65 + Math.random() * 0.4,
          Math.random() < 0.35 ? '#FFF8D6' : '#FFC94D'
        );
      }
    }

    // Trigger parachute release right at midpoint during intro once data has loaded!
    if (sleighState.mode === 'intro' && isIntroActive && currentPerson && !introDropStarted && p >= 0.44) {
      introDropStarted = true;
      startParachuteDrop(window.innerWidth * 0.5, sleighActor.getBoundingClientRect().top + 36);
    }

    if (p >= 1) {
      sleighState.active = false;
      sleighActor.style.opacity = '0';
      // If still loading data during opening, keep sleigh circling gently!
      if (isIntroActive && !currentPerson) {
        launchSleigh('intro', 2.65);
      } else if (isIntroActive && currentPerson && !introDropStarted) {
        // Safety fallback if somehow past midpoint
        introDropStarted = true;
        startParachuteDrop(window.innerWidth * 0.5, Math.max(82, window.innerHeight * 0.16));
      }
    }
  }

  function launchSleigh(mode, dur) {
    if (!sleighActor || isReducedMotion()) return;
    sleighState.active = true;
    sleighState.t = 0;
    sleighState.dur = dur || 2.35;
    sleighState.mode = mode || 'idle';
    if (mode === 'intro' || mode === 'celebrate') {
      audio.playSleighBells();
    }
  }

  function startParachuteDrop(startX, startY) {
    if (!parachuteDrop || !giftScene) return;
    var targetRect = giftViewport.getBoundingClientRect();
    var endY = targetRect.width > 0
      ? (targetRect.top + targetRect.height * 0.42 - 86)
      : (window.innerHeight * 0.34);

    chuteCanopy.classList.remove('is-floating-away');
    parachuteDrop.hidden = false;
    parachuteState.active = true;
    parachuteState.t = 0;
    parachuteState.dur = 0.88;
    parachuteState.startX = startX - window.innerWidth * 0.5;
    parachuteState.startY = startY;
    parachuteState.endY = endY;
  }

  function updateParachute(dt) {
    if (!parachuteState.active || !parachuteDrop) return;
    parachuteState.t += dt / parachuteState.dur;
    var t = Math.min(1, parachuteState.t);
    // Gentle ease-out descent with pendulum swing!
    var ease = 1 - Math.pow(1 - t, 2.2);
    var y = parachuteState.startY + (parachuteState.endY - parachuteState.startY) * ease;
    var sway = Math.sin(t * Math.PI * 3.2) * (1 - t * 0.72) * 26;
    var x = parachuteState.startX * (1 - ease) + sway;
    var rot = Math.sin(t * Math.PI * 3.2) * (1 - t * 0.65) * 16;

    parachuteDrop.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + rot.toFixed(1) + 'deg)';

    if (t >= 1) {
      parachuteState.active = false;
      onParachuteLanded();
    }
  }

  function updateAndDrawCanvas(dt) {
    if (!fxCtx) return;
    try {
      fxCtx.clearRect(0, 0, fxW, fxH);

      // Occasional shooting star in upper night sky
      if (!isLowPerf && !isReducedMotion()) {
        if (!shootingStar.active) {
          shootingStar.nextIn -= dt;
          if (shootingStar.nextIn <= 0) {
            shootingStar.active = true;
            shootingStar.x = fxW * (0.12 + Math.random() * 0.55);
            shootingStar.y = fxH * (0.06 + Math.random() * 0.18);
            shootingStar.vx = 280 + Math.random() * 140;
            shootingStar.vy = 110 + Math.random() * 75;
            shootingStar.age = 0;
            shootingStar.life = 0.75 + Math.random() * 0.25;
            shootingStar.nextIn = 11 + Math.random() * 7;
          }
        } else {
          shootingStar.age += dt;
          shootingStar.x += shootingStar.vx * dt;
          shootingStar.y += shootingStar.vy * dt;
          var sp = shootingStar.age / shootingStar.life;
          var sa = sp < 0.2 ? sp / 0.2 : Math.max(0, 1 - (sp - 0.2) / 0.8);
          var tx = shootingStar.x - shootingStar.vx * 0.14;
          var ty = shootingStar.y - shootingStar.vy * 0.14;
          var sg = fxCtx.createLinearGradient(tx, ty, shootingStar.x, shootingStar.y);
          sg.addColorStop(0, 'rgba(255, 240, 190, 0)');
          sg.addColorStop(1, 'rgba(255, 249, 224, ' + (sa * 0.9).toFixed(2) + ')');
          fxCtx.strokeStyle = sg;
          fxCtx.lineWidth = 2.2;
          fxCtx.lineCap = 'round';
          fxCtx.beginPath();
          fxCtx.moveTo(tx, ty);
          fxCtx.lineTo(shootingStar.x, shootingStar.y);
          fxCtx.stroke();
          if (shootingStar.age >= shootingStar.life) shootingStar.active = false;
        }
      }

      var pxShiftFar = smoothPX * -6;
      var pxShiftMid = smoothPX * -16;
      var pxShiftNear = smoothPX * -34;

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        if (!p.active) continue;

        if (p.kind === 'snow-far' || p.kind === 'snow-mid' || p.kind === 'snow-near') {
          p.y += p.vy * dt;
          if (p.y > fxH + 30) {
            p.y = -24;
            p.x = Math.random() * (fxW + 80) - 40;
          }
          var sx = p.x + Math.sin(elapsedSec * (p.kind === 'snow-near' ? 0.9 : 0.65) + p.phase) * p.sway;
          sx += (p.kind === 'snow-far' ? pxShiftFar : (p.kind === 'snow-mid' ? pxShiftMid : pxShiftNear));
          if (p.kind === 'snow-near' && bokehSprite) {
            fxCtx.globalAlpha = p.alpha;
            fxCtx.drawImage(bokehSprite, sx - p.size, p.y - p.size, p.size * 2, p.size * 2);
          } else {
            fxCtx.globalAlpha = p.alpha;
            fxCtx.fillStyle = '#FFFFFF';
            fxCtx.beginPath();
            fxCtx.arc(sx, p.y, p.size, 0, Math.PI * 2);
            fxCtx.fill();
          }
          continue;
        }

        // Transient FX particles
        p.age += dt;
        if (p.age >= p.life) {
          p.active = false;
          continue;
        }
        var t = p.age / p.life;

        if (p.kind === 'sparkle') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
          p.alpha = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 0.8);
          fxCtx.save();
          fxCtx.globalAlpha = p.alpha;
          fxCtx.translate(p.x, p.y);
          fxCtx.rotate(p.rot);
          fxCtx.fillStyle = p.color;
          drawFourPointStar(fxCtx, p.size);
          fxCtx.restore();
        } else if (p.kind === 'puff') {
          p.vx *= Math.pow(0.18, dt);
          p.vy += 90 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          var pr = p.size * (0.7 + t * 0.85);
          fxCtx.globalAlpha = (1 - t) * 0.72;
          if (bokehSprite && p.color === '#FFFFFF') {
            fxCtx.drawImage(bokehSprite, p.x - pr, p.y - pr, pr * 2, pr * 2);
          } else {
            fxCtx.fillStyle = p.color;
            fxCtx.beginPath();
            fxCtx.arc(p.x, p.y, pr * 0.45, 0, Math.PI * 2);
            fxCtx.fill();
          }
        } else if (p.kind === 'fw') {
          p.vx *= Math.pow(0.32, dt);
          p.vy = p.vy * Math.pow(0.32, dt) + 125 * dt;
          var ox = p.x, oy = p.y;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          fxCtx.globalAlpha = Math.max(0, 1 - t * t);
          fxCtx.strokeStyle = p.color;
          fxCtx.lineWidth = p.size;
          fxCtx.lineCap = 'round';
          fxCtx.beginPath();
          fxCtx.moveTo(ox, oy);
          fxCtx.lineTo(p.x, p.y);
          fxCtx.stroke();
        } else {
          // 3D-projected Tap 2 burst items: stars, baubles, mini candy canes, ribbons
          p.vy += 390 * dt;
          p.vx *= Math.pow(0.55, dt);
          p.vz *= Math.pow(0.65, dt);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          p.rot += p.vrot * dt;

          var depthScale = Math.max(0.45, Math.min(2.2, 520 / Math.max(180, 520 - p.z)));
          var alpha = t < 0.65 ? 1 : Math.max(0, 1 - (t - 0.65) / 0.35);

          fxCtx.save();
          fxCtx.globalAlpha = alpha;
          fxCtx.translate(p.x, p.y);
          fxCtx.scale(depthScale, depthScale);
          fxCtx.rotate(p.rot);

          if (p.kind === 'star3d') {
            fxCtx.fillStyle = p.color;
            drawFivePointStar(fxCtx, p.size * 0.65);
          } else if (p.kind === 'bauble3d') {
            fxCtx.fillStyle = p.color;
            fxCtx.beginPath();
            fxCtx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
            fxCtx.fill();
            fxCtx.fillStyle = 'rgba(255,255,255,0.62)';
            fxCtx.beginPath();
            fxCtx.arc(-p.size * 0.16, -p.size * 0.16, p.size * 0.16, 0, Math.PI * 2);
            fxCtx.fill();
          } else if (p.kind === 'cane3d') {
            fxCtx.strokeStyle = '#FFFFFF';
            fxCtx.lineWidth = 4.2;
            fxCtx.lineCap = 'round';
            fxCtx.beginPath();
            fxCtx.moveTo(-3, 7);
            fxCtx.lineTo(-3, -4);
            fxCtx.arc(1.5, -4, 4.5, Math.PI, 0, false);
            fxCtx.stroke();
            fxCtx.strokeStyle = '#D62839';
            fxCtx.setLineDash([3.5, 3.5]);
            fxCtx.stroke();
            fxCtx.setLineDash([]);
          } else {
            // Curling satin ribbon
            fxCtx.strokeStyle = p.color;
            fxCtx.lineWidth = 3.8;
            fxCtx.lineCap = 'round';
            var wave = Math.sin(p.age * 10 + p.phase) * 4;
            fxCtx.beginPath();
            fxCtx.moveTo(-p.size * 0.55, 0);
            fxCtx.quadraticCurveTo(0, wave * 2, p.size * 0.55, -wave);
            fxCtx.stroke();
          }
          fxCtx.restore();
        }
      }
      fxCtx.globalAlpha = 1;
    } catch (e) {}
  }

  function drawFourPointStar(ctx, r) {
    var inner = r * 0.28;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(inner, -inner);
    ctx.lineTo(r, 0);
    ctx.lineTo(inner, inner);
    ctx.lineTo(0, r);
    ctx.lineTo(-inner, inner);
    ctx.lineTo(-r, 0);
    ctx.lineTo(-inner, -inner);
    ctx.closePath();
    ctx.fill();
  }

  function drawFivePointStar(ctx, r) {
    var inner = r * 0.44;
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var ang = -Math.PI / 2 + i * (Math.PI / 5);
      var rad = i % 2 === 0 ? r : inner;
      var px = Math.cos(ang) * rad;
      var py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  /* ------------------------------------------------------------------------ */
  /*  Opening Scene (~3s, starts during load, skippable, returning skips!)    */
  /* ------------------------------------------------------------------------ */

  function introKey() {
    return 'ss_intro_v1_' + (token || (isDemo ? 'demo' : 'home'));
  }

  function hasSeenIntro() {
    if (forceIntro) return false;
    if (forceSkipIntro) return true;
    if (isDemo && !hasPlayedInitialIntro) return false;
    try { return window.localStorage.getItem(introKey()) === '1'; } catch (e) { return false; }
  }

  function markIntroSeen() {
    hasPlayedInitialIntro = true;
    if (isDemo) return;
    try { window.localStorage.setItem(introKey(), '1'); } catch (e) {}
  }

  function shouldPlayIntro() {
    if (isReducedMotion() || isLowPerf) return false;
    if (hasPlayedInitialIntro && !forceIntro) return false;
    if (hasSeenIntro()) return false;
    return true;
  }

  function beginOpeningScene() {
    if (isIntroActive) return;
    isIntroActive = true;
    introDropStarted = false;
    introPhase = 'flying';
    clearIntroTimers();

    // Start dim: garland bulbs off & cottage windows low
    garlandWrap.classList.add('is-lights-off');
    worldStage.classList.add('is-lights-off');
    for (var i = 0; i < garlandLights.length; i++) garlandLights[i].classList.remove('is-lit');

    introSkipBtn.hidden = false;
    audio.duckMusic(true, 0.35);

    // Immediately fly sleigh across the moon leaving sparkles!
    launchSleigh('intro', 2.25);
  }

  function onParachuteLanded() {
    if (!isIntroActive) return;
    chuteCanopy.classList.add('is-floating-away');
    audio.playLanding();

    // Reveal the full 3D gift right as the parachute gift lands with juicy squash & bounce!
    var gr = giftViewport.getBoundingClientRect();
    var lx = gr.left + gr.width * 0.5;
    var ly = gr.top + gr.height * 0.72;
    spawnSnowPuff(lx, ly);

    giftScene.classList.remove('is-delivering');
    giftScene.classList.add('is-just-landed');

    scheduleIntroTimer(function () {
      parachuteDrop.hidden = true;
    }, 380);

    // Switch garland lights ON one by one (staggered warm golden wave!)
    var sorted = garlandLights.slice();
    for (var i = 0; i < sorted.length; i++) {
      (function (el, idx) {
        scheduleIntroTimer(function () {
          el.classList.add('is-lit');
          if (idx % 3 === 0) audio.playPop(idx % 5);
        }, 120 + idx * 55);
      })(sorted[i], i);
    }

    // Cottage windows & warm snow light pools glow on!
    scheduleIntroTimer(function () {
      worldStage.classList.remove('is-lights-off');
    }, 220);

    // "A gift for NAME" pops in letter by letter!
    scheduleIntroTimer(function () {
      animateNameLetters('A gift for ' + toTitleCaseDisplay(currentPerson ? currentPerson.name : ''));
    }, 260);

    // Settle into idle with peeking Santa & normal music volume
    scheduleIntroTimer(function () {
      settleIntroComplete();
    }, 1150);
  }

  function animateNameLetters(text) {
    clearChildren(giftForEl);
    var frag = document.createDocumentFragment();
    var words = text.split(' ');
    var n = 0;
    words.forEach(function (word, w) {
      // Keep each word whole so long names only wrap at spaces.
      var wordEl = document.createElement('span');
      wordEl.style.display = 'inline-block';
      wordEl.style.whiteSpace = 'nowrap';
      Array.from(word).forEach(function (ch) {
        var span = document.createElement('span');
        span.className = 'char-pop';
        span.textContent = ch;
        span.style.animationDelay = (n * 0.032).toFixed(3) + 's';
        n += 1;
        wordEl.appendChild(span);
      });
      if (w > 0) frag.appendChild(document.createTextNode(' '));
      frag.appendChild(wordEl);
    });
    giftForEl.appendChild(frag);
  }

  function settleIntroComplete() {
    clearIntroTimers();
    isIntroActive = false;
    introPhase = 'done';
    introFinishedOnce = true;
    parachuteState.active = false;
    parachuteDrop.hidden = true;
    introSkipBtn.hidden = true;

    turnAllLightsOn();
    giftScene.classList.remove('is-delivering', 'is-just-landed');
    giftScene.classList.add('is-idle');
    peekingSanta.classList.add('is-idle');
    audio.duckMusic(false, 0.55);
    markIntroSeen();

    if (currentPerson && !currentPerson.guess) {
      var full = 'A gift for ' + toTitleCaseDisplay(currentPerson.name);
      if (!giftForEl.textContent) giftForEl.textContent = full;
      tapHint.textContent = 'Tap to untie';
    }
  }

  function turnAllLightsOn() {
    garlandWrap.classList.remove('is-lights-off');
    worldStage.classList.remove('is-lights-off');
    for (var i = 0; i < garlandLights.length; i++) garlandLights[i].classList.add('is-lit');
  }

  function skipIntroNow() {
    if (!isIntroActive) return;
    if (!currentPerson) return; // keep waiting cleanly while sleigh loops
    giftForEl.textContent = 'A gift for ' + toTitleCaseDisplay(currentPerson.name);
    settleIntroComplete();
  }

  /* ------------------------------------------------------------------------ */
  /*  Scroll Reveal                                                           */
  /* ------------------------------------------------------------------------ */

  var scrollObserver = null;
  function initScrollReveal() {
    if (isReducedMotion() || typeof IntersectionObserver !== 'function') return;
    scrollObserver = new IntersectionObserver(function (entries, obs) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          entries[i].target.classList.remove('is-pending-scroll');
          obs.unobserve(entries[i].target);
        }
      }
    }, { threshold: 0.08 });
  }

  function prepareScrollReveal() {
    if (!scrollObserver || isReducedMotion()) return;
    var items = document.querySelectorAll('#view-revealed .reveal-item');
    for (var i = 0; i < items.length; i++) {
      var el = items[i];
      if (!el.hidden) {
        var r = el.getBoundingClientRect();
        if (r.top > window.innerHeight * 0.94) {
          el.classList.add('is-pending-scroll');
          scrollObserver.observe(el);
        } else {
          el.classList.remove('is-pending-scroll');
        }
      }
    }
  }

  /* ------------------------------------------------------------------------ */
  /*  Events                                                                  */
  /* ------------------------------------------------------------------------ */

  function positionGarlandForDemo() {
    if (!garlandWrap || !demoBar) return;
    var offset = demoBar.hidden ? 0 : demoBar.offsetHeight;
    garlandWrap.style.top = offset + 'px';
  }

  function initMute() {
    updateMuteUI(audio.isMuted());
    audio.onChange(updateMuteUI);
    muteBtn.addEventListener('click', function () { updateMuteUI(audio.toggleMute()); });
  }

  function updateMuteUI(muted) {
    muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    muteBtn.setAttribute('aria-label', muted ? 'Unmute music' : 'Mute music');
  }

  function bindEvents() {
    window.addEventListener('resize', function () {
      resizeCanvas();
      positionGarlandForDemo();
    }, { passive: true });

    window.addEventListener('pointermove', function (ev) {
      pointerClientX = ev.clientX;
      pointerClientY = ev.clientY;
      pointerX = (ev.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerY = (ev.clientY / Math.max(1, window.innerHeight)) * 2 - 1;

      if (!isPointerDown && !views.gift.hidden && tapStep < 2) {
        targetRotY = -30 + pointerX * 14;
        targetRotX = -24 - pointerY * 9;
        // Peeking Santa ducks away shyly when the pointer gets close!
        if (!isIntroActive && peekingSanta) {
          var sr = peekingSanta.getBoundingClientRect();
          if (sr.width > 0) {
            var sx = sr.left + sr.width * 0.5;
            var sy = sr.top + sr.height * 0.5;
            var dist = Math.hypot(pointerClientX - sx, pointerClientY - sy);
            peekingSanta.classList.toggle('is-ducking', dist < 102);
          }
        }
      }
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopMainLoop();
      else startMainLoop();
    });

    introSkipBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      audio.unlock();
      skipIntroNow();
    });

    // Gift drag vs tap (also skips intro or Tap 2 burst!)
    giftViewport.addEventListener('pointerdown', function (ev) {
      isPointerDown = true;
      draggedBeyondTap = false;
      pointerStart.x = ev.clientX;
      pointerStart.y = ev.clientY;
    });
    giftViewport.addEventListener('pointermove', function (ev) {
      if (!isPointerDown) return;
      var dx = ev.clientX - pointerStart.x;
      var dy = ev.clientY - pointerStart.y;
      if (Math.hypot(dx, dy) > 10) draggedBeyondTap = true;
      if (draggedBeyondTap && tapStep < 2 && !isIntroActive) {
        targetRotY = Math.max(-68, Math.min(18, -30 + dx * 0.35));
        targetRotX = Math.max(-42, Math.min(-6, -24 - dy * 0.25));
      }
    });
    giftViewport.addEventListener('pointerup', function () {
      var wasDrag = draggedBeyondTap;
      isPointerDown = false;
      if (!wasDrag) handleGiftTap();
      else { targetRotY = -30; targetRotX = -24; }
      draggedBeyondTap = false;
    });
    giftViewport.addEventListener('pointercancel', function () {
      isPointerDown = false;
      draggedBeyondTap = false;
      targetRotY = -30;
      targetRotX = -24;
    });
    giftViewport.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        handleGiftTap();
      }
    });

    // Allow tapping anywhere on stage during opening/Tap-2 burst to skip
    views.gift.addEventListener('click', function (ev) {
      if (isIntroActive && ev.target !== muteBtn) {
        audio.unlock();
        skipIntroNow();
      } else if (tapStep >= 2 && ev.target === views.gift) {
        finishOpeningToRevealed();
      }
    });

    // Red envelope clue open (FLIP slide FULLY OUT and move IN FRONT!)
    envelopeBtn.addEventListener('click', function () {
      audio.unlock();
      toggleEnvelope(!envelopeShell.classList.contains('is-open'));
    });

    checkClueBtn.addEventListener('click', function () { audio.unlock(); loadGift(); });
    retryBtn.addEventListener('click', function () {
      audio.unlock();
      if (isDemo && currentDemoState === 'error') { switchDemoState('ready'); return; }
      loadGift();
    });

    // Searchable list (searches both raw ALL-CAPS and Title Case seamlessly)
    guessSearch.addEventListener('input', function () {
      searchClearBtn.hidden = !guessSearch.value;
      filterParticipants(guessSearch.value);
    });
    guessSearch.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); moveActiveOption(1); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); moveActiveOption(-1); }
      else if (ev.key === 'Enter') {
        ev.preventDefault();
        if (activeOptionIdx >= 0 && filteredParticipants[activeOptionIdx]) {
          selectParticipant(filteredParticipants[activeOptionIdx]);
        } else if (filteredParticipants.length === 1) {
          selectParticipant(filteredParticipants[0]);
        }
      } else if (ev.key === 'Escape' && guessSearch.value) {
        ev.preventDefault();
        guessSearch.value = '';
        searchClearBtn.hidden = true;
        filterParticipants('');
      }
    });
    searchClearBtn.addEventListener('click', function () {
      guessSearch.value = '';
      searchClearBtn.hidden = true;
      filterParticipants('');
      guessSearch.focus();
    });

    lockAnswerBtn.addEventListener('click', function () {
      audio.unlock();
      if (!currentPerson || !currentPerson.clueReady || currentPerson.guess) return;
      if (!selectedRawGuess) {
        showError(guessError, 'Please pick a name from the list first!');
        guessSearch.focus();
        return;
      }
      hideError(guessError);
      openConfirmModal(selectedRawGuess);
    });

    confirmCancelBtn.addEventListener('click', function () { if (!isSaving) closeConfirmModal(); });
    confirmModal.addEventListener('click', function (ev) { if (ev.target === confirmModal && !isSaving) closeConfirmModal(); });
    confirmLockBtn.addEventListener('click', handleConfirmSave);

    document.addEventListener('keydown', function (ev) {
      if (!globeModal.hidden && ev.key === 'Escape') { ev.preventDefault(); closeGlobeModal(); return; }
      if (isIntroActive && (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Escape')) {
        ev.preventDefault();
        skipIntroNow();
        return;
      }
      if (confirmModal.hidden) return;
      if (ev.key === 'Escape' && !isSaving) { ev.preventDefault(); closeConfirmModal(); return; }
      if (ev.key === 'Tab') trapFocus(ev);
    });

    demoPills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        switchDemoState(pill.getAttribute('data-demo-state'));
      });
    });
  }

  /* ------------------------------------------------------------------------ */
  /*  Red Envelope Clue — Slide Fully Out & Move IN FRONT (Zero Truncation!)  */
  /* ------------------------------------------------------------------------ */

  function toggleEnvelope(open) {
    if (open) {
      audio.playEnvelope();
      envelopeBtn.setAttribute('aria-expanded', 'true');
      envLetter.setAttribute('aria-hidden', 'false');

      // Record closed envelope start position for physical slide-out motion
      var envRect = envelopeBtn.getBoundingClientRect();
      envelopeShell.classList.add('is-open');

      if (!isReducedMotion()) {
        // FLIP: place full letter right inside the pocket lip, then glide UP smoothly!
        var letterRect = envLetter.getBoundingClientRect();
        var startDy = Math.max(48, (envRect.top + 38) - letterRect.top);
        envLetter.style.transition = 'none';
        envLetter.style.transform = 'translate3d(0,' + startDy.toFixed(1) + 'px,0) scale(0.92)';
        envLetter.style.opacity = '0.2';
        envLetter.style.zIndex = '3';
        void envLetter.offsetWidth;

        // First clear the flap/pocket (small delay so seal cracks & flap flips first!)
        window.requestAnimationFrame(function () {
          envLetter.style.transition = 'transform 0.68s cubic-bezier(0.22, 1, 0.36, 1) 0.18s, opacity 0.28s ease 0.18s';
          envLetter.style.opacity = '1';
          envLetter.style.zIndex = '8';
          envLetter.style.transform = 'translate3d(0, 0, 0) scale(1)';
        });
      } else {
        envLetter.style.transform = 'translate3d(0, 0, 0) scale(1)';
        envLetter.style.opacity = '1';
        envLetter.style.zIndex = '8';
      }
    } else {
      envelopeBtn.setAttribute('aria-expanded', 'false');
      envLetter.setAttribute('aria-hidden', 'true');
      envelopeShell.classList.remove('is-open');
      envLetter.style.transition = '';
      envLetter.style.transform = '';
      envLetter.style.opacity = '';
      envLetter.style.zIndex = '';
    }
  }

  /* ------------------------------------------------------------------------ */
  /*  Demo mode                                                               */
  /* ------------------------------------------------------------------------ */

  function normalizeDemoState(raw) {
    if (raw === 'pending' || raw === 'locked' || raw === 'invalid' || raw === 'error') return raw;
    return 'ready';
  }

  function updateDemoPills() {
    demoPills.forEach(function (pill) {
      var active = pill.getAttribute('data-demo-state') === currentDemoState;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function switchDemoState(stateName) {
    if (isSaving) return;
    clearTimers();
    clearIntroTimers();
    closeConfirmModal(true);
    closeGlobeModal();
    isIntroActive = false;
    introSkipBtn.hidden = true;
    parachuteDrop.hidden = true;
    parachuteState.active = false;
    turnAllLightsOn();
    currentDemoState = normalizeDemoState(stateName);
    demoLockedGuess = '';
    demoSimulateLostOnce = false;
    updateDemoPills();
    if (window.history && window.history.replaceState) {
      var next = new URLSearchParams(window.location.search);
      next.set('demo', '1');
      next.set('state', currentDemoState);
      window.history.replaceState(null, '', window.location.pathname + '?' + next.toString());
    }
    loadGift();
  }

  /* ------------------------------------------------------------------------ */
  /*  Load gift data (unchanged API/retry/error logic!)                       */
  /* ------------------------------------------------------------------------ */

  function loadGift() {
    clearTimers();
    clearFxBurstParticles();
    tapStep = 0;
    rigRotX = -24; rigRotY = -30; targetRotX = -24; targetRotY = -30;
    giftScene.classList.remove('is-idle', 'is-untied', 'is-shaking', 'is-opened', 'is-card-up', 'is-delivering', 'is-just-landed');
    giftViewport.classList.remove('is-opened');
    giftForEl.classList.remove('is-fading');
    peekingSanta.classList.remove('is-idle', 'is-ducking');
    cinematicDim.classList.remove('is-active');
    revealBanner.hidden = true;
    revealBanner.classList.remove('is-show', 'is-glint');
    hillsWrap.classList.remove('is-celebrating');
    views.revealed.classList.remove('is-entering');
    tapHint.textContent = '';
    giftViewport.setAttribute('aria-label', 'Tap to untie the ribbon');

    // Start the magical opening scene WHILE data loads (never show an empty screen!)
    if (shouldPlayIntro()) {
      currentPerson = null;
      loadingPill.hidden = true;
      showView('loading');
      beginOpeningScene();
      // Only show the subtle loading pill if data takes noticeably long (>1.1s)
      scheduleIntroTimer(function () {
        if (!currentPerson) loadingPill.hidden = false;
      }, 1100);
    } else {
      turnAllLightsOn();
      loadingPill.hidden = false;
      showView('loading');
    }

    views.loading.setAttribute('aria-busy', 'true');

    if (isDemo) {
      window.setTimeout(function () {
        var fixture = DEMO_STATES[currentDemoState] || DEMO_STATES.ready;
        var clone = JSON.parse(JSON.stringify(fixture));
        if (currentDemoState === 'ready' && demoLockedGuess) clone.guess = demoLockedGuess;
        handleLoadResponse(clone);
      }, 280);
      return;
    }

    var liveUrl;
    try {
      var u = new URL(apiUrl);
      u.searchParams.set('id', token);
      u.searchParams.set('_t', String(Date.now()));
      liveUrl = u.toString();
    } catch (e) {
      settleIntroOnError();
      showMessage('Check setup link', 'The app URL in config.js does not look complete yet. Please check setup and try again.', true);
      return;
    }

    fetchJsonWithTimeout(liveUrl, { method: 'GET', cache: 'no-store' }, 15000)
      .then(handleLoadResponse)
      .catch(function () {
        settleIntroOnError();
        showMessage('Connection hiccup', 'We could not reach the Secret Santa list right now. Check your connection and tap "Try again".', true);
      });
  }

  function settleIntroOnError() {
    clearIntroTimers();
    isIntroActive = false;
    parachuteState.active = false;
    parachuteDrop.hidden = true;
    introSkipBtn.hidden = true;
    turnAllLightsOn();
  }

  function handleLoadResponse(data) {
    views.loading.setAttribute('aria-busy', 'false');

    if (!data || typeof data !== 'object') {
      settleIntroOnError();
      showMessage('Connection hiccup', 'The server sent back an unexpected response. Please try again.', true);
      return;
    }
    if (!data.ok) {
      settleIntroOnError();
      var code = data.error || 'UNKNOWN';
      if (code === 'MISSING_TOKEN') {
        showMessage('Missing gift link', data.message || 'Please scan the QR code on your gift to open your page.', false);
        return;
      }
      if (code === 'INVALID_TOKEN' || code === 'DUPLICATE_TOKEN' || code === 'INVALID_PERSON') {
        showMessage("We couldn't find that gift", data.message || 'Please double-check the QR code on your gift.', false);
        return;
      }
      showMessage('Could not open your gift', data.message || 'Something went wrong. Please try again.', true);
      return;
    }

    currentPerson = {
      name: String(data.name || ''),
      wish: String(data.wish || ''),
      clue: String(data.clue || ''),
      clueReady: Boolean(data.clueReady),
      guess: String(data.guess || '').trim(),
      participants: Array.isArray(data.participants) ? data.participants.map(String) : []
    };

    populateRevealed(currentPerson, false);

    if (currentPerson.guess) {
      settleIntroOnError();
      hillsWrap.classList.add('is-celebrating');
      markIntroSeen();
      showView('revealed');
      views.revealed.classList.add('is-entering');
      prepareScrollReveal();
      return;
    }

    var pretty = toTitleCaseDisplay(currentPerson.name);
    rbName.textContent = pretty;

    if (isIntroActive) {
      // Keep playing opening scene seamlessly; stage the gift hidden until parachute lands!
      loadingPill.hidden = true;
      giftForEl.textContent = '';
      tapHint.textContent = '';
      giftScene.classList.add('is-delivering');
      showView('gift');
      // If sleigh already passed release point while waiting, release right away!
      if (!introDropStarted && (!sleighState.active || sleighState.t >= 0.42)) {
        introDropStarted = true;
        startParachuteDrop(window.innerWidth * 0.5, Math.max(82, window.innerHeight * 0.16));
      }
    } else {
      turnAllLightsOn();
      giftForEl.textContent = 'A gift for ' + pretty;
      tapHint.textContent = 'Tap to untie';
      giftScene.classList.add('is-idle');
      peekingSanta.classList.add('is-idle');
      showView('gift');
    }
  }

  /* ------------------------------------------------------------------------ */
  /*  Two-tap 3D Gift Opening (~2.5s dramatic sequence, skippable!)           */
  /* ------------------------------------------------------------------------ */

  function handleGiftTap() {
    audio.unlock();
    if (!currentPerson) return;

    if (isIntroActive) {
      skipIntroNow();
      return;
    }

    if (isReducedMotion() || tapStep >= 2) {
      finishOpeningToRevealed();
      return;
    }

    if (tapStep === 0) {
      tapStep = 1;
      giftScene.classList.remove('is-idle', 'is-just-landed');
      giftScene.classList.add('is-untied');
      tapHint.textContent = 'Tap to open!';
      giftViewport.setAttribute('aria-label', 'Tap to open your gift');
      audio.playUntie();
      return;
    }

    // Tap 2: Half-second anticipation pause (dim + shake + rising shimmer!) -> Explosion! -> Light gathers into Name -> Cards rise!
    tapStep = 2;
    tapHint.textContent = '';
    giftForEl.classList.add('is-fading');
    giftViewport.setAttribute('aria-label', 'Tap to skip opening');
    giftScene.classList.remove('is-idle', 'is-just-landed');
    giftScene.classList.add('is-shaking');
    cinematicDim.classList.add('is-active');
    audio.playShimmer();

    // Phase B: Lid shoots off + golden light column + 3D burst toward viewer!
    scheduleTimer(function () {
      giftScene.classList.remove('is-shaking');
      giftScene.classList.add('is-opened');
      giftViewport.classList.add('is-opened');
      targetRotY = -20; targetRotX = -22;
      giftRig.style.transform = 'rotateX(-22deg) rotateY(-20deg)';
      audio.playOpen();

      var gr = giftScene.getBoundingClientRect();
      spawnOpeningBurst(gr.left + gr.width * 0.5, gr.top + gr.height * 0.35);
    }, 480);

    // Phase C: Golden light gathers into "Merry Christmas" + Name
    scheduleTimer(function () {
      giftScene.classList.add('is-card-up');
      revealBanner.hidden = false;
      void revealBanner.offsetWidth;
      revealBanner.classList.add('is-show');
    }, 860);

    // Single crisp travelling sparkle glint across the name!
    scheduleTimer(function () {
      revealBanner.classList.add('is-glint');
    }, 1620);

    // Phase D: Clear burst & pop-up cards rise smoothly into place (~2.5s total!)
    scheduleTimer(function () {
      finishOpeningToRevealed();
    }, 2560);
  }

  function finishOpeningToRevealed() {
    clearTimers();
    clearFxBurstParticles();
    cinematicDim.classList.remove('is-active');
    revealBanner.hidden = true;
    revealBanner.classList.remove('is-show', 'is-glint');
    showView('revealed');
    views.revealed.classList.remove('is-entering');
    void views.revealed.offsetWidth;
    views.revealed.classList.add('is-entering');
    prepareScrollReveal();
    try { greetingTitle.focus({ preventScroll: true }); } catch (e) {}
  }

  /* ------------------------------------------------------------------------ */
  /*  Render opened cards (Title Case display; raw strings preserved!)        */
  /* ------------------------------------------------------------------------ */

  function populateRevealed(person, celebrateLock) {
    var displayName = toTitleCaseDisplay(person.name);
    greetingTitle.textContent = displayName;
    greetingTitle.classList.toggle('is-long-word', !hasNonLatin(displayName) && longestWord(displayName) >= 14);
    wishText.textContent = person.wish;

    if (person.clueReady && person.clue) {
      clueText.textContent = person.clue;
      clueReadyWrap.hidden = false;
      cluePending.hidden = true;
      if (person.guess) {
        envelopeShell.classList.add('is-open');
        envelopeBtn.setAttribute('aria-expanded', 'true');
        envLetter.setAttribute('aria-hidden', 'false');
        envLetter.style.transition = '';
        envLetter.style.transform = '';
        envLetter.style.opacity = '';
        envLetter.style.zIndex = '';
      } else {
        envelopeShell.classList.remove('is-open');
        envelopeBtn.setAttribute('aria-expanded', 'false');
        envLetter.setAttribute('aria-hidden', 'true');
        envLetter.style.transition = '';
        envLetter.style.transform = '';
        envLetter.style.opacity = '';
        envLetter.style.zIndex = '';
      }
    } else {
      clueText.textContent = '';
      clueReadyWrap.hidden = true;
      cluePending.hidden = false;
    }

    if (person.guess) {
      guessCard.hidden = true;
      lockedCard.hidden = false;
      lockedCard.classList.remove('is-pending-scroll');
      lockedName.textContent = toTitleCaseDisplay(person.guess);
      hillsWrap.classList.add('is-celebrating');
      goldPadlock.classList.remove('is-snapping');

      if (celebrateLock && !isReducedMotion()) {
        void goldPadlock.offsetWidth;
        goldPadlock.classList.add('is-snapping');
        // Santa sleigh flies past in celebration + fireworks illuminate the snow!
        launchSleigh('celebrate', 3.4);
        triggerLockFireworks();
      }
      return;
    }

    lockedCard.hidden = true;
    lockedName.textContent = '';

    if (!person.clueReady) {
      guessCard.hidden = true;
      return;
    }

    // Keep RAW strings, sort by friendly Title Case display
    sortedParticipants = person.participants
      .filter(function (n) { return n && n !== person.name; })
      .slice()
      .sort(function (a, b) {
        return toTitleCaseDisplay(a).localeCompare(toTitleCaseDisplay(b));
      });

    selectedRawGuess = '';
    guessSearch.value = '';
    searchClearBtn.hidden = true;
    selectedReadout.hidden = true;
    selectedNameEl.textContent = '';
    hideError(guessError);
    lockAnswerBtn.disabled = false;
    filterParticipants('');
    guessCard.hidden = false;
  }

  function triggerLockFireworks() {
    bodyEl.classList.add('is-celebrating');
    window.setTimeout(function () { bodyEl.classList.remove('is-celebrating'); }, 3200);
    var bursts = [
      { d: 80, x: 0.24, y: 0.24, c: '#FFC94D' },
      { d: 420, x: 0.76, y: 0.2, c: '#FF5C6C' },
      { d: 820, x: 0.5, y: 0.16, c: '#4BE38E' },
      { d: 1240, x: 0.34, y: 0.28, c: '#FFE6A3' }
    ];
    for (var i = 0; i < bursts.length; i++) {
      (function (b) {
        scheduleTimer(function () {
          spawnFireworkBurst(fxW * b.x, fxH * b.y, b.c);
          audio.playFirework();
        }, b.d);
      })(bursts[i]);
    }
  }

  /* ------------------------------------------------------------------------ */
  /*  Searchable list (fast for 143+ names, Santa hat on selected choice!)    */
  /* ------------------------------------------------------------------------ */

  function filterParticipants(query) {
    var q = String(query || '').trim().toLowerCase();
    if (!q) {
      filteredParticipants = sortedParticipants.slice();
    } else {
      var starts = [];
      var rest = [];
      for (var i = 0; i < sortedParticipants.length; i++) {
        var raw = sortedParticipants[i];
        var low = raw.toLowerCase();
        var idx = low.indexOf(q);
        if (idx === 0) starts.push(raw);
        else if (idx > 0) rest.push(raw);
      }
      filteredParticipants = starts.concat(rest);
    }
    activeOptionIdx = filteredParticipants.indexOf(selectedRawGuess);
    renderList();
  }

  function renderList() {
    clearChildren(guessListbox);
    if (filteredParticipants.length === 0) {
      guessListbox.hidden = true;
      guessEmpty.hidden = false;
      return;
    }
    guessListbox.hidden = false;
    guessEmpty.hidden = true;

    var frag = document.createDocumentFragment();
    for (var i = 0; i < filteredParticipants.length; i++) {
      (function (rawName, idx) {
        var li = document.createElement('li');
        li.setAttribute('role', 'presentation');
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option-btn';
        btn.setAttribute('role', 'option');
        var sel = rawName === selectedRawGuess;
        btn.setAttribute('aria-selected', sel ? 'true' : 'false');
        if (idx === activeOptionIdx) btn.classList.add('is-active');

        var label = document.createElement('span');
        label.textContent = toTitleCaseDisplay(rawName);
        btn.appendChild(label);

        if (sel) {
          var pickedWrap = document.createElement('span');
          pickedWrap.className = 'option-picked-wrap';
          pickedWrap.setAttribute('aria-hidden', 'true');
          var hat = document.createElement('span');
          hat.className = 'santa-hat-badge';
          hat.innerHTML = SANTA_HAT_SVG;
          var badge = document.createElement('span');
          badge.className = 'picked-label';
          badge.textContent = 'Picked';
          pickedWrap.appendChild(hat);
          pickedWrap.appendChild(badge);
          btn.appendChild(pickedWrap);
        }

        btn.addEventListener('click', function () {
          audio.unlock();
          selectParticipant(rawName);
        });
        li.appendChild(btn);
        frag.appendChild(li);
      })(filteredParticipants[i], i);
    }
    guessListbox.appendChild(frag);
  }

  function moveActiveOption(delta) {
    if (!filteredParticipants.length) return;
    if (activeOptionIdx < 0) activeOptionIdx = delta > 0 ? 0 : filteredParticipants.length - 1;
    else activeOptionIdx = (activeOptionIdx + delta + filteredParticipants.length) % filteredParticipants.length;
    var btns = guessListbox.querySelectorAll('.option-btn');
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('is-active', i === activeOptionIdx);
    if (btns[activeOptionIdx] && btns[activeOptionIdx].scrollIntoView) btns[activeOptionIdx].scrollIntoView({ block: 'nearest' });
  }

  function selectParticipant(rawName) {
    selectedRawGuess = rawName;
    hideError(guessError);
    audio.playSelect();
    selectedNameEl.textContent = toTitleCaseDisplay(rawName);
    selectedReadout.hidden = false;
    activeOptionIdx = filteredParticipants.indexOf(rawName);
    renderList();
  }

  /* ------------------------------------------------------------------------ */
  /*  Confirm modal & save (displays Title Case, SENDS unchanged raw name!)   */
  /* ------------------------------------------------------------------------ */

  function openConfirmModal(rawName) {
    pendingRawGuess = rawName;
    confirmName.textContent = toTitleCaseDisplay(rawName);
    hideError(saveError);
    setSaving(false);
    lastFocusedBeforeModal = document.activeElement;
    confirmModal.hidden = false;
    confirmLockBtn.focus();
  }

  function closeConfirmModal(skipRestore) {
    confirmModal.hidden = true;
    pendingRawGuess = '';
    hideError(saveError);
    setSaving(false);
    if (!skipRestore && lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
      lastFocusedBeforeModal.focus();
    }
  }

  function trapFocus(ev) {
    var els = [confirmCancelBtn, confirmLockBtn].filter(function (el) { return !el.disabled; });
    if (!els.length) { ev.preventDefault(); return; }
    var first = els[0];
    var last = els[els.length - 1];
    if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
  }

  function setSaving(saving) {
    isSaving = saving;
    confirmLockBtn.disabled = saving;
    confirmCancelBtn.disabled = saving;
    lockAnswerBtn.disabled = saving;
    confirmLockBtn.textContent = saving ? 'Saving...' : (saveError.hidden ? 'Lock it!' : 'Try again');
    if (!saving && !confirmModal.hidden && document.activeElement === document.body) {
      try { confirmLockBtn.focus(); } catch (e) {}
    }
  }

  function handleConfirmSave() {
    if (isSaving || !pendingRawGuess || !currentPerson) return;
    audio.unlock();
    hideError(saveError);
    setSaving(true);

    if (isDemo) {
      window.setTimeout(function () {
        if (demoSimulateLostOnce) {
          demoSimulateLostOnce = false;
          demoLockedGuess = pendingRawGuess;
          showError(saveError, 'Connection dropped before we got a reply. Tap "Try again" to confirm your answer.');
          setSaving(false);
          return;
        }
        var finalGuess = demoLockedGuess || pendingRawGuess;
        demoLockedGuess = finalGuess;
        finishSave(finalGuess);
      }, 320);
      return;
    }

    // ALWAYS send original, unchanged raw participant name to the server!
    fetchJsonWithTimeout(
      apiUrl,
      {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ id: token, guess: pendingRawGuess })
      },
      18000
    )
      .then(function (data) {
        if (!data || typeof data !== 'object') {
          showError(saveError, 'We could not confirm your save. Tap "Try again" to finish.');
          setSaving(false);
          return;
        }
        if (data.ok && data.guess) {
          finishSave(String(data.guess));
          return;
        }
        if (data.error === 'CLUE_NOT_READY') {
          closeConfirmModal(true);
          currentPerson.clueReady = false;
          populateRevealed(currentPerson, false);
          return;
        }
        showError(saveError, data.message || 'Could not save right now. Please tap "Try again".');
        setSaving(false);
      })
      .catch(function () {
        showError(saveError, 'Connection dropped before we could confirm. Tap "Try again" to check your saved answer.');
        setSaving(false);
      });
  }

  function finishSave(savedRawGuess) {
    currentPerson.guess = savedRawGuess;
    audio.playLock();
    closeConfirmModal(true);
    populateRevealed(currentPerson, true);
    try {
      lockedMessage.focus({ preventScroll: true });
      lockedCard.scrollIntoView({ behavior: 'auto', block: 'center' });
    } catch (e) {}
  }

  /* ------------------------------------------------------------------------ */
  /*  Hidden Glassy Snow Globe Easter Egg (Zero Extra Canvas — GPU CSS Dots!) */
  /* ------------------------------------------------------------------------ */

  function nextGlobeWish() {
    if (globeDeck.length === 0) {
      globeDeck = SNOW_GLOBE_WISHES.slice();
      for (var i = globeDeck.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = globeDeck[i]; globeDeck[i] = globeDeck[j]; globeDeck[j] = t;
      }
      if (globeDeck.length > 1 && globeDeck[globeDeck.length - 1] === lastGlobeWish) {
        var s = globeDeck[0]; globeDeck[0] = globeDeck[globeDeck.length - 1]; globeDeck[globeDeck.length - 1] = s;
      }
    }
    var picked = globeDeck.pop();
    lastGlobeWish = picked;
    return picked;
  }

  function initSnowGlobeModal() {
    var size = 212;
    var r = size / 2;
    var specks = [];
    var frag = document.createDocumentFragment();
    for (var i = 0; i < 28; i++) {
      var dot = document.createElement('span');
      var sz = 2.6 + Math.random() * 2.8;
      dot.className = 'g-flake' + (i % 5 === 0 ? ' is-gold' : '');
      dot.style.width = sz.toFixed(1) + 'px';
      dot.style.height = sz.toFixed(1) + 'px';
      dot.style.opacity = (0.55 + Math.random() * 0.42).toFixed(2);
      frag.appendChild(dot);
      specks.push({
        el: dot,
        x: r + (Math.random() - 0.5) * 140,
        y: r + (Math.random() - 0.5) * 140,
        vx: 0, vy: 14 + Math.random() * 14
      });
    }
    globeSnowField.appendChild(frag);

    var swirl = 0;
    var raf = null;
    var last = 0;

    function draw(now) {
      if (globeModal.hidden || document.hidden) { raf = null; return; }
      var dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      swirl *= Math.pow(0.24, dt);

      for (var i = 0; i < specks.length; i++) {
        var s = specks[i];
        var dx = s.x - r, dy = s.y - r;
        var dist = Math.hypot(dx, dy) || 1;
        if (swirl > 0.08 && !isReducedMotion()) {
          s.vx += (-dy / dist) * swirl * 220 * dt;
          s.vy += (dx / dist) * swirl * 90 * dt - swirl * 95 * dt;
        }
        s.vy += (20 - s.vy) * dt * 1.4;
        s.vx *= Math.pow(0.35, dt);
        if (!isReducedMotion()) { s.x += s.vx * dt; s.y += s.vy * dt; }
        var ndx = s.x - r, ndy = s.y - r, ndist = Math.hypot(ndx, ndy);
        if (ndist > r - 10) {
          var scale = (r - 10) / ndist;
          s.x = r + ndx * scale; s.y = r + ndy * scale;
          if (s.y > size - 44 && swirl < 0.2) { s.y = 16 + Math.random() * 22; s.x = r + (Math.random() - 0.5) * 116; }
        }
        s.el.style.transform = 'translate3d(' + s.x.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px,0)';
      }
      raf = window.requestAnimationFrame(draw);
    }

    globeSim = {
      start: function () { if (raf !== null) return; last = performance.now(); raf = window.requestAnimationFrame(draw); },
      shake: function () {
        swirl = Math.min(4.8, swirl + 3.6);
        if (!isReducedMotion()) {
          bigGlobe.classList.remove('is-shaking');
          void bigGlobe.offsetWidth;
          bigGlobe.classList.add('is-shaking');
        }
        this.start();
      }
    };

    function showNextWish() {
      audio.unlock();
      audio.playUntie();
      globeWishText.textContent = nextGlobeWish();
      globeSim.shake();
    }

    miniGlobeBtn.addEventListener('click', function () {
      audio.unlock();
      globeModal.hidden = false;
      globeWishText.textContent = nextGlobeWish();
      globeSim.shake();
      globeCloseBtn.focus();
    });
    globeCloseBtn.addEventListener('click', closeGlobeModal);
    globeModal.addEventListener('click', function (ev) { if (ev.target === globeModal) closeGlobeModal(); });

    var gDragStart = null, gDragged = false;
    bigGlobeStage.addEventListener('pointerdown', function (ev) { gDragStart = { x: ev.clientX, y: ev.clientY }; gDragged = false; });
    bigGlobeStage.addEventListener('pointermove', function (ev) {
      if (!gDragStart) return;
      var dist = Math.hypot(ev.clientX - gDragStart.x, ev.clientY - gDragStart.y);
      bigGlobe.style.transform = 'rotateY(' + Math.max(-20, Math.min(20, (ev.clientX - gDragStart.x) * 0.25)).toFixed(1) + 'deg)';
      if (dist > 34 && !gDragged) { gDragged = true; showNextWish(); }
    });
    bigGlobeStage.addEventListener('pointerup', function () { if (!gDragged) showNextWish(); gDragStart = null; gDragged = false; bigGlobe.style.transform = ''; });
    bigGlobeStage.addEventListener('pointercancel', function () { gDragStart = null; gDragged = false; bigGlobe.style.transform = ''; });
  }

  function closeGlobeModal() {
    if (globeModal.hidden) return;
    globeModal.hidden = true;
    try { miniGlobeBtn.focus(); } catch (e) {}
  }

  /* ------------------------------------------------------------------------ */
  /*  Helpers                                                                 */
  /* ------------------------------------------------------------------------ */

  function showView(name) {
    Object.keys(views).forEach(function (k) { views[k].hidden = (k !== name); });
    bodyEl.setAttribute('data-state', name);
    window.scrollTo(0, 0);
  }

  function showMessage(title, body, showRetry) {
    clearTimers();
    views.loading.setAttribute('aria-busy', 'false');
    messageTitle.textContent = title;
    messageBody.textContent = body;
    retryBtn.hidden = !showRetry;
    showView('message');
  }

  function showError(el, msg) { el.textContent = msg; el.hidden = false; }
  function hideError(el) { el.textContent = ''; el.hidden = true; }
  function clearChildren(el) { while (el.firstChild) el.removeChild(el.firstChild); }

  function scheduleTimer(fn, ms) {
    var id = window.setTimeout(function () {
      openTimers = openTimers.filter(function (t) { return t !== id; });
      fn();
    }, ms);
    openTimers.push(id);
  }

  function clearTimers() {
    for (var i = 0; i < openTimers.length; i++) window.clearTimeout(openTimers[i]);
    openTimers = [];
  }

  function scheduleIntroTimer(fn, ms) {
    var id = window.setTimeout(function () {
      introTimers = introTimers.filter(function (t) { return t !== id; });
      fn();
    }, ms);
    introTimers.push(id);
  }

  function clearIntroTimers() {
    for (var i = 0; i < introTimers.length; i++) window.clearTimeout(introTimers[i]);
    introTimers = [];
  }

  function isReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function fetchJsonWithTimeout(url, options, timeoutMs) {
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = null;
    var req = Object.assign({ redirect: 'follow' }, options || {});
    if (controller) {
      req.signal = controller.signal;
      timer = window.setTimeout(function () { controller.abort(); }, timeoutMs);
    }
    return fetch(url, req)
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.text(); })
      .then(function (txt) { return JSON.parse(txt); })
      .finally(function () { if (timer !== null) window.clearTimeout(timer); });
  }
})();
