/* ============================================================
   BURGER BROS — game logic
   ============================================================ */
(() => {
  'use strict';

  const $ = (sel) => document.querySelector(sel);

  /* ---------------- data ---------------- */
  const ING = {
    bottomBun: { name: 'Bottom Bun', emoji: '🍞', cls: 'l-bottomBun' },
    patty:     { name: 'Patty',      emoji: '🥩', cls: 'l-patty' },
    cheese:    { name: 'Cheese',     emoji: '🧀', cls: 'l-cheese' },
    lettuce:   { name: 'Lettuce',    emoji: '🥬', cls: 'l-lettuce' },
    tomato:    { name: 'Tomato',     emoji: '🍅', cls: 'l-tomato' },
    onion:     { name: 'Onion',      emoji: '🧅', cls: 'l-onion' },
    pickle:    { name: 'Pickles',    emoji: '🥒', cls: 'l-pickle' },
    bacon:     { name: 'Bacon',      emoji: '🥓', cls: 'l-bacon' },
    egg:       { name: 'Egg',        emoji: '🍳', cls: 'l-egg' },
    topBun:    { name: 'Top Bun',    emoji: '🍞', cls: 'l-topBun' }
  };

  const ING_ORDER = [
    'bottomBun', 'patty', 'cheese', 'lettuce', 'tomato',
    'onion', 'pickle', 'bacon', 'egg', 'topBun'
  ];
  const SHORTCUTS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
  const KEY_TO_ING = {};
  ING_ORDER.forEach((id, i) => { KEY_TO_ING[SHORTCUTS[i]] = id; });

  const CUSTOMERS = [
    { emoji: '🧑', name: 'Riley' },
    { emoji: '👩', name: 'Maya' },
    { emoji: '👨', name: 'Theo' },
    { emoji: '🧓', name: 'Gus' },
    { emoji: '👧', name: 'Pip' },
    { emoji: '👦', name: 'Milo' },
    { emoji: '🧔', name: 'Dana' },
    { emoji: '👱‍♀️', name: 'June' },
    { emoji: '👩‍🦰', name: 'Rosa' },
    { emoji: '🧑‍🦱', name: 'Alex' },
    { emoji: '👨‍🦳', name: 'Sal' },
    { emoji: '🧑‍🎤', name: 'Nico' }
  ];

  const LINES = {
    greet: [
      'One burger, please!',
      "I'm starving. Let's go!",
      'Make it exactly like the ticket!',
      'No pressure... but I am very hungry.',
      'Ooh, this place smells amazing.',
      'I heard the chef here is a legend.',
      'Lunch rush never waits!',
      'Surprise me — no wait, follow the ticket.'
    ],
    happy: [
      'Mmm! Perfect!',
      'Exactly what I wanted!',
      'Five stars, chef!',
      "Chef's kiss.",
      'That is a beautiful burger.',
      "Best burger in town!",
      'Worth the wait!'
    ],
    angry: [
      "Too slow! I'm outta here.",
      "I'll just go hungry...",
      'Not cool, chef.',
      'My lunch break is over!',
      'I had places to be...'
    ],
    wrong: [
      'Wait... that is not my order.',
      'Hmm. Did you read the ticket?',
      'That does not look right, chef.',
      'I asked for something else...'
    ]
  };

  const DAY_SIZE = 5;
  const MAX_LIVES = 3;
  const BEST_KEY = 'burgerBrosBest';
  const SOUND_KEY = 'burgerBrosSound';

  /* ---------------- refs ---------------- */
  const el = {
    game: $('#game'),
    dayVal: $('#dayVal'),
    cashVal: $('#cashVal'),
    comboVal: $('#comboVal'),
    comboPill: $('#comboPill'),
    hearts: $('#hearts'),
    soundBtn: $('#soundBtn'),
    customerCard: $('#customerCard'),
    avatar: $('#avatar'),
    customerName: $('#customerName'),
    bubble: $('#bubble'),
    timerFill: $('#timerFill'),
    timerText: $('#timerText'),
    orderList: $('#orderList'),
    orderCount: $('#orderCount'),
    station: $('#station'),
    stationHint: $('#stationHint'),
    burger: $('#burgerStack'),
    undoBtn: $('#undoBtn'),
    trashBtn: $('#trashBtn'),
    serveBtn: $('#serveBtn'),
    pantryGrid: $('#pantryGrid'),
    toast: $('#toast'),
    dayBanner: $('#dayBanner'),
    startOverlay: $('#startOverlay'),
    overOverlay: $('#overOverlay'),
    startBest: $('#startBest'),
    overBest: $('#overBest'),
    overReason: $('#overReason'),
    finalCash: $('#finalCash'),
    finalServed: $('#finalServed'),
    finalCombo: $('#finalCombo'),
    startBtn: $('#startBtn'),
    replayBtn: $('#replayBtn')
  };

  /* ---------------- state ---------------- */
  const state = {
    playing: false,
    busy: false,
    day: 1,
    cash: 0,
    combo: 0,
    bestCombo: 0,
    lives: MAX_LIVES,
    served: 0,
    recipe: [],
    stack: [],
    wrong: new Set(),
    timeLeft: 0,
    orderTime: 0,
    customer: null,
    soundOn: true,
    best: 0
  };

  let audioCtx = null;
  let lastFrame = 0;
  let toastTimer = null;
  let bannerTimer = null;

  /* ---------------- helpers ---------------- */
  const rand = (n) => Math.floor(Math.random() * n);
  const pick = (arr) => arr[rand(arr.length)];
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const money = (n) => '$' + Math.round(n).toLocaleString('en-US');

  function loadNum(key, fallback) {
    try {
      const v = parseInt(localStorage.getItem(key) || '', 10);
      return Number.isFinite(v) ? v : fallback;
    } catch (err) { return fallback; }
  }
  function loadStr(key) {
    try { return localStorage.getItem(key); } catch (err) { return null; }
  }
  function saveStr(key, value) {
    try { localStorage.setItem(key, value); } catch (err) { /* ignore */ }
  }

  function recordBest() {
    if (state.cash > state.best) {
      state.best = state.cash;
      saveStr(BEST_KEY, String(state.best));
    }
  }

  function restartClass(node, cls, ms) {
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
    clearTimeout(node._fxTimer);
    node._fxTimer = setTimeout(() => node.classList.remove(cls), ms);
  }

  /* ---------------- sound ---------------- */
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { audioCtx = new AC(); } catch (err) { return null; }
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function tone(freq, start, dur, type = 'sine', vol = 0.05, endFreq = 0) {
    if (!state.soundOn) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  const sfx = {
    pop(n = 1) { tone(280 + n * 28, 0, 0.07, 'triangle', 0.045); },
    undo() { tone(240, 0, 0.06, 'sine', 0.035, 195); },
    trash() { tone(210, 0, 0.09, 'sawtooth', 0.028, 110); },
    error() {
      tone(190, 0, 0.14, 'sawtooth', 0.04, 120);
      tone(150, 0.11, 0.18, 'sawtooth', 0.035, 90);
    },
    success() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.065, 0.14, 'triangle', 0.05));
    },
    timeout() {
      [392, 311, 233].forEach((f, i) => tone(f, i * 0.14, 0.18, 'sine', 0.055));
    },
    day() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.075, 0.16, 'square', 0.03));
    },
    start() {
      [392, 523, 659].forEach((f, i) => tone(f, i * 0.085, 0.16, 'triangle', 0.05));
    },
    gameover() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.17, 0.28, 'sawtooth', 0.04));
    }
  };

  /* ---------------- setup ---------------- */
  function buildPantry() {
    const frag = document.createDocumentFragment();
    ING_ORDER.forEach((id, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ing-btn';
      btn.dataset.ing = id;
      btn.title = `Add ${ING[id].name} (key ${SHORTCUTS[i]})`;
      btn.innerHTML =
        `<span class="key">${SHORTCUTS[i]}</span>` +
        `<span class="ing-emoji">${ING[id].emoji}</span>` +
        `<span class="ing-name">${ING[id].name}</span>`;
      btn.addEventListener('click', () => {
        addIngredient(id);
        btn.blur();
      });
      frag.appendChild(btn);
    });
    el.pantryGrid.appendChild(frag);
  }

  function bindEvents() {
    el.startBtn.addEventListener('click', startGame);
    el.replayBtn.addEventListener('click', startGame);
    el.undoBtn.addEventListener('click', () => { undo(); el.undoBtn.blur(); });
    el.trashBtn.addEventListener('click', () => { trash(); el.trashBtn.blur(); });
    el.serveBtn.addEventListener('click', () => { serve(); el.serveBtn.blur(); });
    el.soundBtn.addEventListener('click', toggleSound);

    document.addEventListener('keydown', (e) => {
      if (!state.playing) {
        if (e.key === 'Enter' && !el.overOverlay.classList.contains('hidden')) {
          e.preventDefault();
          startGame();
        } else if (e.key === 'Enter' && !el.startOverlay.classList.contains('hidden')) {
          e.preventDefault();
          startGame();
        }
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        serve();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        undo();
      } else if (e.key === 'Delete') {
        e.preventDefault();
        trash();
      } else if (KEY_TO_ING[e.key]) {
        e.preventDefault();
        addIngredient(KEY_TO_ING[e.key]);
      }
    });
  }

  /* ---------------- game flow ---------------- */
  function startGame() {
    ensureAudio();
    el.startOverlay.classList.add('hidden');
    el.overOverlay.classList.add('hidden');

    state.playing = true;
    state.busy = false;
    state.day = 1;
    state.cash = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.lives = MAX_LIVES;
    state.served = 0;
    state.stack = [];
    state.wrong.clear();

    clearStackDom();
    updateHUD();
    renderHearts();
    sfx.start();
    newOrder();
  }

  function makeRecipe(day) {
    let pool;
    if (day <= 2) {
      pool = ['patty', 'cheese', 'lettuce', 'tomato'];
    } else if (day <= 4) {
      pool = ['patty', 'cheese', 'lettuce', 'tomato', 'onion', 'pickle'];
    } else {
      pool = ['patty', 'cheese', 'lettuce', 'tomato', 'onion', 'pickle', 'bacon', 'egg'];
    }

    let count = 2 + Math.floor((day - 1) / 2);
    if (day >= 2 && Math.random() < 0.55) count += 1;
    count = Math.min(count, pool.length, 6);

    const others = shuffle(pool.filter((id) => id !== 'patty'));
    const inner = ['patty'];
    for (const id of others) {
      if (inner.length >= count) break;
      inner.push(id);
    }
    shuffle(inner);
    return ['bottomBun', ...inner, 'topBun'];
  }

  function newOrder() {
    if (!state.playing) return;

    state.busy = false;
    state.wrong.clear();
    state.stack = [];
    clearStackDom();

    state.recipe = makeRecipe(state.day);
    state.customer = pick(CUSTOMERS);
    state.orderTime = Math.max(20, 37 - (state.day - 1) * 1.8) + state.recipe.length * 1.1;
    state.timeLeft = state.orderTime;

    setCustomer();
    renderOrder(true);
    updateTimer();
    updateHint();

    el.station.classList.remove('shake');
    el.burger.classList.remove('shake', 'served');
  }

  function setCustomer() {
    el.avatar.textContent = state.customer.emoji;
    el.customerName.textContent = state.customer.name;
    el.bubble.textContent = pick(LINES.greet);
    el.customerCard.classList.remove('happy', 'angry', 'enter');
    void el.customerCard.offsetWidth;
    el.customerCard.classList.add('enter');
  }

  function setMood(mood) {
    el.customerCard.classList.remove('happy', 'angry');
    if (mood) el.customerCard.classList.add(mood);
  }

  function setBubble(text) {
    el.bubble.textContent = text;
  }

  function addIngredient(id) {
    if (!ING[id]) return;
    if (!state.playing) return;
    if (state.busy) return;

    if (state.stack.length >= 14) {
      toast('Whoa — that stack is tall enough!', 'warn');
      return;
    }

    clearWrongMarks();
    state.stack.push(id);
    appendLayer(id);
    renderOrder(false);
    updateHint();
    sfx.pop(state.stack.length);
  }

  function appendLayer(id) {
    const node = document.createElement('div');
    node.className = 'layer ' + ING[id].cls;
    node.dataset.ing = id;
    el.burger.appendChild(node);
  }

  function undo() {
    if (!state.playing || state.busy) return;
    if (!state.stack.length) {
      toast('Nothing to undo yet.', 'warn');
      return;
    }
    state.stack.pop();
    clearWrongMarks();
    const last = el.burger.lastElementChild;
    if (last) last.remove();
    renderOrder(false);
    updateHint();
    sfx.undo();
  }

  function trash() {
    if (!state.playing || state.busy) return;
    if (!state.stack.length) {
      toast('The plate is already clean.', 'warn');
      return;
    }
    state.stack = [];
    state.wrong.clear();
    clearStackDom();
    renderOrder(false);
    updateHint();
    sfx.trash();
  }

  function serve() {
    if (!state.playing || state.busy) return;

    if (!state.stack.length) {
      toast('Your plate is empty!', 'warn');
      shakeBurger();
      sfx.error();
      return;
    }

    const exact =
      state.stack.length === state.recipe.length &&
      state.stack.every((id, i) => id === state.recipe[i]);

    if (!exact) {
      handleWrong();
      return;
    }

    state.busy = true;
    const ratio = Math.max(0, state.timeLeft / state.orderTime);
    const multiplier = 1 + Math.min(state.combo, 10) * 0.1;
    const base = 4 + state.recipe.length * 2 + (state.day - 1) * 3;
    const tip = Math.round(10 * ratio);
    const pay = Math.round((base + tip) * multiplier);

    state.cash += pay;
    state.served += 1;
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.wrong.clear();

    recordBest();

    updateHUD();
    setMood('happy');
    setBubble(pick(LINES.happy));
    spawnMoney(`+${money(pay)}`);
    el.burger.classList.add('served');
    sfx.success();

    const dayDone = state.served % DAY_SIZE === 0;
    if (dayDone) {
      const oldDay = state.day;
      setTimeout(() => {
        if (!state.playing) return;
        const bonus = 10 + oldDay * 5;
        state.day += 1;
        state.cash += bonus;
        recordBest();
        updateHUD();
        showBanner(state.day);
        toast(`Day ${state.day}! +${money(bonus)} day bonus`, 'good');
        confetti(22);
        sfx.day();
      }, 480);
    }

    setTimeout(() => {
      if (state.playing) newOrder();
    }, 1150);
  }

  function handleWrong() {
    state.combo = 0;
    updateHUD();

    state.wrong.clear();
    state.stack.forEach((id, i) => {
      if (id !== state.recipe[i]) state.wrong.add(i);
    });
    [...el.burger.children].forEach((child, i) => {
      child.classList.toggle('wrong', state.wrong.has(i));
    });

    const isPrefix =
      state.stack.length < state.recipe.length &&
      state.stack.every((id, i) => id === state.recipe[i]);

    let msg;
    if (isPrefix) {
      msg = 'Not finished yet — add the missing layers!';
    } else if (state.stack.length < state.recipe.length) {
      msg = 'Not quite — check the ticket!';
    } else if (state.stack.length > state.recipe.length) {
      msg = 'Too many layers on that burger!';
    } else {
      msg = "That's not the order — check the ticket!";
    }

    toast(msg, 'bad');
    setMood('angry');
    setBubble(pick(LINES.wrong));
    shakeBurger();
    sfx.error();

    state.timeLeft = Math.max(1.5, state.timeLeft - 3);
    updateTimer();
  }

  function timeout() {
    if (!state.playing || state.busy) return;

    state.busy = true;
    state.timeLeft = 0;
    state.lives = Math.max(0, state.lives - 1);
    state.combo = 0;
    state.wrong.clear();

    updateHUD();
    renderHearts();
    updateTimer();
    setMood('angry');
    setBubble(pick(LINES.angry));
    shakeStation();
    sfx.timeout();
    toast('Patience ran out! −1 life', 'bad');

    if (state.lives <= 0) {
      setTimeout(endGame, 1100);
    } else {
      setTimeout(() => {
        if (state.playing) newOrder();
      }, 1400);
    }
  }

  function endGame() {
    state.playing = false;
    state.busy = true;

    recordBest();

    el.finalCash.textContent = money(state.cash);
    el.finalServed.textContent = String(state.served);
    el.finalCombo.textContent = 'x' + state.bestCombo;
    el.overBest.textContent = money(state.best);
    el.startBest.textContent = money(state.best);
    el.overReason.textContent = state.served > 0
      ? `${state.served} burger${state.served === 1 ? '' : 's'} served. The lunch rush won this time.`
      : 'The lunch rush won this time.';

    el.overOverlay.classList.remove('hidden');
    sfx.gameover();
  }

  /* ---------------- rendering ---------------- */
  function clearStackDom() {
    el.burger.innerHTML = '';
    el.burger.classList.remove('served');
    state.wrong.clear();
  }

  function clearWrongMarks() {
    state.wrong.clear();
    [...el.burger.children].forEach((child) => child.classList.remove('wrong'));
  }

  function renderOrder(animate) {
    el.orderList.innerHTML = '';
    const frag = document.createDocumentFragment();

    state.recipe.forEach((id, i) => {
      const done = i < state.stack.length && state.stack[i] === id;
      const item = document.createElement('div');
      item.className = 'order-item' + (done ? ' done' : '');
      if (animate) item.style.animationDelay = (i * 30) + 'ms';
      item.innerHTML =
        `<span class="order-num">${i + 1}</span>` +
        `<span class="order-emoji">${ING[id].emoji}</span>` +
        `<span class="order-name">${ING[id].name}</span>` +
        `<span class="order-check">✓</span>`;
      frag.appendChild(item);
    });

    el.orderList.appendChild(frag);
    el.orderCount.textContent = `${state.recipe.length} layers`;
  }

  function updateHint() {
    const n = state.stack.length;
    const total = state.recipe.length;
    let text = 'Start with the bottom bun';
    let ready = false;

    if (n > 0 && n < total) {
      const prefix = state.stack.every((id, i) => id === state.recipe[i]);
      text = prefix ? `${n} / ${total} layers` : `${n} / ${total} layers · check ticket`;
    } else if (n === total && total > 0) {
      const exact = state.stack.every((id, i) => id === state.recipe[i]);
      text = exact ? 'Ready to serve!' : 'Check the ticket!';
      ready = exact;
    } else if (n > total) {
      text = 'Too many layers!';
    }

    el.stationHint.textContent = text;
    el.stationHint.classList.toggle('ready', ready);
  }

  function updateHUD() {
    el.dayVal.textContent = state.day;
    el.cashVal.textContent = money(state.cash);
    el.comboVal.textContent = 'x' + (1 + Math.min(state.combo, 10) * 0.1).toFixed(1);
    el.comboPill.classList.toggle('hot', state.combo >= 2);
  }

  function renderHearts() {
    let html = '';
    for (let i = 0; i < MAX_LIVES; i++) {
      html += `<span class="heart${i < state.lives ? '' : ' empty'}">${i < state.lives ? '❤️' : '🤍'}</span>`;
    }
    el.hearts.innerHTML = html;
    el.hearts.setAttribute('aria-label', `${state.lives} of ${MAX_LIVES} lives left`);
  }

  function updateTimer() {
    if (!state.orderTime) return;
    const ratio = Math.max(0, Math.min(1, state.timeLeft / state.orderTime));
    el.timerFill.style.width = (ratio * 100).toFixed(2) + '%';
    el.timerFill.className =
      'timer-fill' + (ratio <= 0.18 ? ' danger' : ratio <= 0.4 ? ' warn' : '');
    el.timerText.textContent = Math.max(0, Math.ceil(state.timeLeft)) + 's';
  }

  /* ---------------- effects ---------------- */
  function shakeStation() {
    restartClass(el.station, 'shake', 420);
  }

  function shakeBurger() {
    restartClass(el.burger, 'shake', 420);
  }

  function spawnMoney(text) {
    const node = document.createElement('div');
    node.className = 'money-pop';
    node.textContent = text;
    el.station.appendChild(node);
    setTimeout(() => node.remove(), 1100);
  }

  function confetti(count) {
    const chars = ['✨', '⭐', '🍔', '🍟', '🎉', '🥳'];
    for (let i = 0; i < count; i++) {
      const node = document.createElement('span');
      node.className = 'confetti';
      node.textContent = pick(chars);
      const angle = Math.random() * Math.PI * 2;
      const dist = 70 + Math.random() * 150;
      node.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      node.style.setProperty('--dy', `${Math.sin(angle) * dist - 30}px`);
      node.style.setProperty('--rot', `${(Math.random() * 2 - 1) * 360}deg`);
      node.style.animationDelay = `${Math.random() * 0.12}s`;
      el.station.appendChild(node);
      setTimeout(() => node.remove(), 1250);
    }
  }

  function toast(message, type = '') {
    el.toast.textContent = message;
    el.toast.className = 'toast show' + (type ? ' ' + type : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove('show');
    }, 1750);
  }

  function showBanner(day) {
    el.dayBanner.innerHTML = `<span>DAY</span><strong>${day}</strong>`;
    el.dayBanner.classList.remove('show');
    void el.dayBanner.offsetWidth;
    el.dayBanner.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => el.dayBanner.classList.remove('show'), 1550);
  }

  function toggleSound() {
    state.soundOn = !state.soundOn;
    el.soundBtn.textContent = state.soundOn ? '🔊' : '🔇';
    saveStr(SOUND_KEY, state.soundOn ? 'on' : 'off');
    if (state.soundOn) {
      ensureAudio();
      sfx.pop(3);
      toast('Sound on', 'good');
    } else {
      toast('Sound off', 'warn');
    }
  }

  /* ---------------- loop ---------------- */
  function loop(ts) {
    if (!lastFrame) lastFrame = ts;
    const dt = Math.min(0.06, Math.max(0, (ts - lastFrame) / 1000));
    lastFrame = ts;

    if (state.playing && !state.busy && state.timeLeft > 0) {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        updateTimer();
        timeout();
      } else {
        updateTimer();
      }
    }
    requestAnimationFrame(loop);
  }

  /* ---------------- init ---------------- */
  function init() {
    state.best = loadNum(BEST_KEY, 0);
    state.soundOn = loadStr(SOUND_KEY) !== 'off';
    el.soundBtn.textContent = state.soundOn ? '🔊' : '🔇';
    el.startBest.textContent = money(state.best);

    buildPantry();
    bindEvents();
    renderHearts();
    updateHUD();
    requestAnimationFrame(loop);
  }

  init();
})();
