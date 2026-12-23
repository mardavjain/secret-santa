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
  var snowFar = document.getElementById('snow-far');
  var snowMid = document.getElementById('snow-mid');
  var snowNear = document.getElementById('snow-near');
  var confettiStage = document.getElementById('confetti-stage');
  var hillsWrap = document.getElementById('hills-wrap');

  var demoBar = document.getElementById('demo-bar');
  var demoPills = Array.prototype.slice.call(document.querySelectorAll('.demo-pill'));
  var muteBtn = document.getElementById('mute-btn');

  var views = {
    loading: document.getElementById('view-loading'),
    gift: document.getElementById('view-gift'),
    revealed: document.getElementById('view-revealed'),
    message: document.getElementById('view-message')
  };

  var giftForEl = document.getElementById('gift-for');
  var giftViewport = document.getElementById('gift-viewport');
  var giftScene = document.getElementById('gift-scene');
  var giftRig = document.getElementById('gift-rig');
  var risingCard = document.getElementById('rising-card');
  var rcName = document.getElementById('rc-name');
  var tapHint = document.getElementById('tap-hint');

  var greetingTitle = document.getElementById('greeting-title');
  var wishText = document.getElementById('wish-text');
  var clueReadyWrap = document.getElementById('clue-ready-wrap');
  var envelopeBtn = document.getElementById('envelope-btn');
  var clueText = document.getElementById('clue-text');
  var revealedClueSheet = document.getElementById('revealed-clue-sheet');
  var clueSheetText = document.getElementById('clue-sheet-text');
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
  var goldSeal3d = document.getElementById('gold-seal-3d');

  var miniGlobeBtn = document.getElementById('mini-globe-btn');
  var globeModal = document.getElementById('globe-modal');
  var bigGlobeStage = document.getElementById('big-globe-stage');
  var bigGlobe = document.getElementById('big-globe');
  var globeSnowCanvas = document.getElementById('globe-snow-canvas');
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

  var currentDemoState = normalizeDemoState(params.get('state'));
  var demoLockedGuess = '';
  var demoSimulateLostOnce = params.get('state') === 'save-lost';

  var currentPerson = null;
  var tapStep = 0; // 0 = wrapped, 1 = bow popped, 2 = opening/card rising
  var openTimers = [];
  var isLowPerf = false;

  // Store RAW participant strings so POST always sends exact original casing
  var sortedParticipants = [];
  var filteredParticipants = [];
  var selectedRawGuess = '';
  var activeOptionIdx = -1;
  var pendingRawGuess = '';
  var isSaving = false;
  var lastFocusedBeforeModal = null;

  var pointerX = 0;
  var pointerY = 0;
  var rigRotX = -24;
  var rigRotY = -30;
  var targetRotX = -24;
  var targetRotY = -30;
  var isPointerDown = false;
  var pointerStart = { x: 0, y: 0 };
  var draggedBeyondTap = false;

  var globeDeck = [];
  var lastGlobeWish = '';
  var globeSim = null;

  var mainRaf = null;
  var lastFrameTs = 0;
  var elapsedSec = 0;
  var fpsAccum = 0;
  var fpsFrames = 0;
  var snowFlakes = [];
  var confettiItems = [];

  var reducedMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var audio = window.SantaAudio || {
    isMuted: function () { return true; },
    onChange: function () {},
    unlock: function () {},
    toggleMute: function () { return true; },
    playUntie: function () {},
    playOpen: function () {},
    playLock: function () {},
    playEnvelope: function () {}
  };

  /* ------------------------------------------------------------------------ */
  /*  Init                                                                    */
  /* ------------------------------------------------------------------------ */

  initMute();
  initSnow();
  initScrollReveal();
  initSnowGlobeModal();
  bindEvents();
  startMainLoop();

  if (isDemo) {
    demoBar.hidden = false;
    bodyEl.classList.add('has-demo-bar');
    updateDemoPills();
    loadGift();
  } else if (!token) {
    showMessage('Missing gift link', 'This page opens from the QR code attached to your gift. Please scan your tag with your phone camera.', false);
  } else if (!apiUrl) {
    showMessage('Almost ready', 'The Secret Santa app URL has not been added to config.js yet. Please check back once setup is finished.', true);
  } else {
    loadGift();
  }

  /* ------------------------------------------------------------------------ */
  /*  Time-based animation loop (pauses when hidden, adapts for slow phones)  */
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

    fpsAccum += dt;
    fpsFrames++;
    if (fpsAccum >= 1.6) {
      var fps = fpsFrames / fpsAccum;
      fpsAccum = 0;
      fpsFrames = 0;
      if (fps < 32 && !isLowPerf) {
        isLowPerf = true;
        bodyEl.classList.add('is-slow-device');
        reduceSnowForSlowDevice();
      }
    }

    var vh = window.innerHeight + 48;
    var vw = window.innerWidth + 48;
    for (var i = 0; i < snowFlakes.length; i++) {
      var f = snowFlakes[i];
      if (!f.active) continue;
      f.y += f.speed * dt;
      if (f.y > vh) { f.y = -12; f.x = Math.random() * vw; }
      var sway = Math.sin(elapsedSec * f.swayFreq + f.phase) * f.swayAmp;
      f.el.style.transform = 'translate3d(' + (f.x + sway).toFixed(1) + 'px,' + f.y.toFixed(1) + 'px,0)';
    }
    snowFar.style.transform = 'translate3d(' + (pointerX * -6).toFixed(1) + 'px,' + (pointerY * -4).toFixed(1) + 'px,0)';
    snowMid.style.transform = 'translate3d(' + (pointerX * -14).toFixed(1) + 'px,' + (pointerY * -8).toFixed(1) + 'px,0)';
    snowNear.style.transform = 'translate3d(' + (pointerX * -24).toFixed(1) + 'px,' + (pointerY * -12).toFixed(1) + 'px,0)';

    if (!views.gift.hidden && tapStep < 2) {
      var idleY = Math.sin(elapsedSec * 0.72) * 5;
      var idleX = Math.sin(elapsedSec * 0.5) * 2;
      var k = 1 - Math.exp(-6.5 * dt);
      rigRotY += ((targetRotY + idleY) - rigRotY) * k;
      rigRotX += ((targetRotX + idleX) - rigRotX) * k;
      giftRig.style.transform = 'rotateX(' + rigRotX.toFixed(2) + 'deg) rotateY(' + rigRotY.toFixed(2) + 'deg)';
    }

    for (var c = confettiItems.length - 1; c >= 0; c--) {
      var p = confettiItems[c];
      p.age += dt;
      if (p.age >= p.life) {
        if (p.el.parentNode) p.el.parentNode.removeChild(p.el);
        confettiItems.splice(c, 1);
        continue;
      }
      p.vy += 320 * dt;
      p.vx *= Math.pow(0.45, dt);
      p.vz *= Math.pow(0.55, dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;
      p.rz += p.vrz * dt;
      var alpha = 1 - Math.max(0, (p.age - p.life * 0.6) / (p.life * 0.4));
      p.el.style.opacity = alpha.toFixed(2);
      p.el.style.transform =
        'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,' + p.z.toFixed(1) + 'px) ' +
        'rotateX(' + p.rx.toFixed(0) + 'deg) rotateY(' + p.ry.toFixed(0) + 'deg) rotateZ(' + p.rz.toFixed(0) + 'deg)';
    }

    mainRaf = window.requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------ */
  /*  Snowfall                                                                */
  /* ------------------------------------------------------------------------ */

  function initSnow() {
    if (isReducedMotion()) return;
    var layers = [
      { el: snowFar, cls: 'flake flake-far', count: 16, minSpd: 14, maxSpd: 26, sway: 10 },
      { el: snowMid, cls: 'flake flake-mid', count: 12, minSpd: 28, maxSpd: 44, sway: 16 },
      { el: snowNear, cls: 'flake flake-near', count: 8, minSpd: 46, maxSpd: 68, sway: 22 }
    ];
    var vw = window.innerWidth + 48;
    var vh = window.innerHeight + 48;
    for (var l = 0; l < layers.length; l++) {
      var cfg = layers[l];
      var frag = document.createDocumentFragment();
      for (var i = 0; i < cfg.count; i++) {
        var dot = document.createElement('span');
        dot.className = cfg.cls;
        frag.appendChild(dot);
        snowFlakes.push({
          el: dot, active: true,
          x: Math.random() * vw, y: Math.random() * vh,
          speed: cfg.minSpd + Math.random() * (cfg.maxSpd - cfg.minSpd),
          swayFreq: 0.45 + Math.random() * 0.5,
          swayAmp: cfg.sway * (0.6 + Math.random() * 0.6),
          phase: Math.random() * Math.PI * 2
        });
      }
      cfg.el.appendChild(frag);
    }
  }

  function reduceSnowForSlowDevice() {
    for (var i = 0; i < snowFlakes.length; i++) {
      if (i % 2 === 1) {
        snowFlakes[i].active = false;
        snowFlakes[i].el.style.display = 'none';
      }
    }
  }

  /* ------------------------------------------------------------------------ */
  /*  3D Burst: Stars, Baubles & Mini Candy Canes                             */
  /* ------------------------------------------------------------------------ */

  function spawnFestiveBurst(originEl, totalCount) {
    if (isReducedMotion() || !confettiStage) return;
    clearConfetti();
    var rect = originEl.getBoundingClientRect();
    var ox = rect.left + rect.width * 0.5;
    var oy = rect.top + rect.height * 0.42;
    var count = isLowPerf ? Math.min(24, totalCount) : totalCount;
    var baubleColours = ['#D62839', '#FFC94D', '#2E9E5B', '#FFFFFF'];
    var frag = document.createDocumentFragment();

    for (var i = 0; i < count; i++) {
      var el = document.createElement('span');
      var kind = i % 3;
      if (kind === 0) {
        el.className = 'burst-item burst-star';
        el.style.background = i % 2 === 0 ? '#FFC94D' : '#FFFFFF';
      } else if (kind === 1) {
        el.className = 'burst-item burst-bauble';
        el.style.background = baubleColours[i % baubleColours.length];
      } else {
        el.className = 'burst-item burst-cane';
      }
      frag.appendChild(el);

      var spread = (Math.random() - 0.5) * 2.2;
      confettiItems.push({
        el: el,
        x: ox + (Math.random() - 0.5) * 44,
        y: oy + (Math.random() - 0.5) * 18,
        z: (Math.random() - 0.5) * 180,
        vx: spread * 170,
        vy: -(210 + Math.random() * 230),
        vz: (Math.random() - 0.5) * 220,
        rx: Math.random() * 360,
        ry: Math.random() * 360,
        rz: Math.random() * 360,
        vrx: (Math.random() - 0.5) * 520,
        vry: (Math.random() - 0.5) * 520,
        vrz: (Math.random() - 0.5) * 340,
        age: 0,
        life: 1.55 + Math.random() * 0.7
      });
    }
    confettiStage.appendChild(frag);
  }

  function clearConfetti() {
    confettiItems = [];
    if (confettiStage) clearChildren(confettiStage);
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
    window.addEventListener('pointermove', function (ev) {
      pointerX = (ev.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerY = (ev.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      if (!isPointerDown && !views.gift.hidden && tapStep < 2) {
        targetRotY = -30 + pointerX * 14;
        targetRotX = -24 - pointerY * 9;
      }
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopMainLoop();
      else startMainLoop();
    });

    // Gift drag vs tap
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
      if (draggedBeyondTap && tapStep < 2) {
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

    // Red envelope clue open
    envelopeBtn.addEventListener('click', function () {
      audio.unlock();
      var opening = !envelopeBtn.classList.contains('is-open');
      envelopeBtn.classList.toggle('is-open', opening);
      envelopeBtn.setAttribute('aria-expanded', opening ? 'true' : 'false');
      if (opening) {
        audio.playEnvelope();
        scheduleTimer(function () {
          revealedClueSheet.hidden = false;
        }, isReducedMotion() ? 0 : 280);
      } else {
        revealedClueSheet.hidden = true;
      }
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
    closeConfirmModal(true);
    closeGlobeModal();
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
  /*  Load gift data (unchanged API/retry/error logic)                        */
  /* ------------------------------------------------------------------------ */

  function loadGift() {
    clearTimers();
    clearConfetti();
    tapStep = 0;
    rigRotX = -24; rigRotY = -30; targetRotX = -24; targetRotY = -30;
    giftScene.classList.remove('is-untied', 'is-opened', 'is-card-up');
    giftViewport.classList.remove('is-opened');
    risingCard.classList.remove('is-rising');
    hillsWrap.classList.remove('is-celebrating');
    tapHint.textContent = 'Tap to untie';
    giftViewport.setAttribute('aria-label', 'Tap to untie the ribbon');

    showView('loading');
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
      showMessage('Check setup link', 'The app URL in config.js does not look complete yet. Please check setup and try again.', true);
      return;
    }

    fetchJsonWithTimeout(liveUrl, { method: 'GET', cache: 'no-store' }, 15000)
      .then(handleLoadResponse)
      .catch(function () {
        showMessage('Connection hiccup', 'We could not reach the Secret Santa list right now. Check your connection and tap "Try again".', true);
      });
  }

  function handleLoadResponse(data) {
    views.loading.setAttribute('aria-busy', 'false');

    if (!data || typeof data !== 'object') {
      showMessage('Connection hiccup', 'The server sent back an unexpected response. Please try again.', true);
      return;
    }
    if (!data.ok) {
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
      hillsWrap.classList.add('is-celebrating');
      showView('revealed');
      prepareScrollReveal();
    } else {
      var pretty = toTitleCaseDisplay(currentPerson.name);
      giftForEl.textContent = 'For ' + pretty;
      rcName.textContent = pretty;
      showView('gift');
    }
  }

  /* ------------------------------------------------------------------------ */
  /*  Two-tap 3D Gift Opening (skippable with another tap)                    */
  /* ------------------------------------------------------------------------ */

  function handleGiftTap() {
    audio.unlock();
    if (!currentPerson) return;

    if (isReducedMotion() || tapStep >= 2) {
      finishOpeningToRevealed();
      return;
    }

    if (tapStep === 0) {
      tapStep = 1;
      giftScene.classList.add('is-untied');
      tapHint.textContent = 'Tap to open!';
      giftViewport.setAttribute('aria-label', 'Tap to open your gift');
      audio.playUntie();
      return;
    }

    tapStep = 2;
    giftScene.classList.add('is-untied', 'is-opened');
    giftViewport.classList.add('is-opened');
    targetRotY = -20; targetRotX = -22;
    giftRig.style.transform = 'rotateX(-22deg) rotateY(-20deg)';
    tapHint.textContent = '';
    giftViewport.setAttribute('aria-label', 'Tap to skip opening');
    audio.playOpen();
    spawnFestiveBurst(giftScene, 50);

    scheduleTimer(function () {
      giftScene.classList.add('is-card-up');
      risingCard.classList.add('is-rising');
    }, 340);

    scheduleTimer(function () {
      finishOpeningToRevealed();
    }, 1820);
  }

  function finishOpeningToRevealed() {
    clearTimers();
    clearConfetti();
    showView('revealed');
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
      clueSheetText.textContent = person.clue;
      clueReadyWrap.hidden = false;
      cluePending.hidden = true;
      if (person.guess) {
        envelopeBtn.classList.add('is-open');
        envelopeBtn.setAttribute('aria-expanded', 'true');
        revealedClueSheet.hidden = false;
      } else {
        envelopeBtn.classList.remove('is-open');
        envelopeBtn.setAttribute('aria-expanded', 'false');
        revealedClueSheet.hidden = true;
      }
    } else {
      clueText.textContent = '';
      clueSheetText.textContent = '';
      clueReadyWrap.hidden = true;
      cluePending.hidden = false;
    }

    if (person.guess) {
      guessCard.hidden = true;
      lockedCard.hidden = false;
      lockedCard.classList.remove('is-pending-scroll');
      lockedName.textContent = toTitleCaseDisplay(person.guess);
      hillsWrap.classList.add('is-celebrating');
      goldSeal3d.classList.remove('is-stamping');
      if (celebrateLock && !isReducedMotion()) {
        void goldSeal3d.offsetWidth;
        goldSeal3d.classList.add('is-stamping');
        spawnFestiveBurst(goldSeal3d, 34);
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

  /* ------------------------------------------------------------------------ */
  /*  Searchable list                                                         */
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
          var badge = document.createElement('span');
          badge.setAttribute('aria-hidden', 'true');
          badge.textContent = 'Picked';
          badge.style.fontSize = '13px';
          btn.appendChild(badge);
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
      lockedMessage.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    } catch (e) {}
  }

  /* ------------------------------------------------------------------------ */
  /*  Hidden Snow Globe Easter Egg                                            */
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
    var ctx = globeSnowCanvas.getContext ? globeSnowCanvas.getContext('2d') : null;
    var size = globeSnowCanvas.width;
    var r = size / 2;
    var specks = [];
    for (var i = 0; i < 30; i++) {
      specks.push({
        x: r + (Math.random() - 0.5) * 140,
        y: r + (Math.random() - 0.5) * 140,
        vx: 0, vy: 14 + Math.random() * 14,
        sz: 1.8 + Math.random() * 2.2,
        gold: i % 5 === 0
      });
    }
    var swirl = 0;
    var raf = null;
    var last = 0;

    function draw(now) {
      if (globeModal.hidden || document.hidden || !ctx) { raf = null; return; }
      var dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      ctx.clearRect(0, 0, size, size);
      swirl *= Math.pow(0.24, dt);

      for (var i = 0; i < specks.length; i++) {
        var s = specks[i];
        var dx = s.x - r, dy = s.y - r;
        var dist = Math.hypot(dx, dy) || 1;
        if (swirl > 0.08 && !isReducedMotion()) {
          s.vx += (-dy / dist) * swirl * 220 * dt;
          s.vy += (dx / dist) * swirl * 90 * dt - swirl * 95 * dt;
        }
        s.vy += (22 - s.vy) * dt * 1.5;
        s.vx *= Math.pow(0.35, dt);
        if (!isReducedMotion()) { s.x += s.vx * dt; s.y += s.vy * dt; }
        var ndx = s.x - r, ndy = s.y - r, ndist = Math.hypot(ndx, ndy);
        if (ndist > r - 10) {
          var scale = (r - 10) / ndist;
          s.x = r + ndx * scale; s.y = r + ndy * scale;
          if (s.y > size - 42 && swirl < 0.2) { s.y = 18 + Math.random() * 22; s.x = r + (Math.random() - 0.5) * 110; }
        }
        ctx.fillStyle = s.gold ? '#FFC94D' : '#FFFFFF';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.sz, 0, Math.PI * 2); ctx.fill();
      }
      raf = window.requestAnimationFrame(draw);
    }

    globeSim = {
      start: function () { if (!ctx || raf !== null) return; last = performance.now(); raf = window.requestAnimationFrame(draw); },
      shake: function () {
        swirl = Math.min(4.6, swirl + 3.4);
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
