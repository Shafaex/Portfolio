'use strict';

(() => {
  // Keep original file numbers, including the two alternate drawings in Pack 1.
  const packs = [
    [
      ['1', 'Hello', 'Waving next to the word Hi', 'Hey everyone!'],
      ['2', 'Cozy', 'Green beanie, glasses and yellow jacket', 'Ready for a cozy stream'],
      ['3', '3D', 'Wearing 3D glasses and holding a snack', 'This is going to be good'],
      ['4', 'Nice', 'Winking with a thumbs up', 'Nice one!'],
      ['5', 'Boba', 'Sipping bubble tea', 'Tea break'],
      ['6', 'Rage', 'Clenched fist and yellow lightning', 'One more try'],
      ['7', 'Notes', 'Taking notes with a blue pen', 'Writing that down'],
      ['3a', 'Popcorn', 'Holding a striped carton of popcorn', 'Just here to watch'],
      ['7a', 'Online', 'Looking at a phone', 'Watching on mobile']
    ],
    [
      ['1', 'Love', 'Hugging a pink heart', 'Thanks for the support'],
      ['2', 'Confused', 'Looking puzzled under question marks', 'Wait, what happened?'],
      ['3', 'Tea', 'Taking a sip from a teacup', 'Morning chat!'],
      ['4', 'Loading', 'A loading circle above a puzzled face', 'Still processing'],
      ['5', 'Peek', 'Peeking around a blue wall', 'Is it safe yet?'],
      ['6', 'Wave', 'Smiling and waving', 'Welcome back!'],
      ['7', 'Crown', 'Wearing a golden crown', 'That win was yours']
    ],
    [
      ['1', 'Hi', 'Waving with one hand raised', 'Hi from Dhaka!'],
      ['2', 'Hype', 'Cheering with blue and pink glow sticks', 'Let’s go!'],
      ['3', 'Heart', 'Smiling with a pink heart', 'Much love chat'],
      ['4', 'GG', 'Holding a GG sign', 'What a game'],
      ['5', 'Victory', 'Raising a fist in celebration', 'We did it!'],
      ['6', 'Sleep', 'Sleeping under a blue blanket', 'Goodnight everyone']
    ],
    [
      ['1', 'Hey', 'Waving with a wide smile', 'Hey, good to see you'],
      ['2', 'Fired up', 'Fist raised against flames', 'Time for a rematch'],
      ['3', 'Sip', 'Drinking purple bubble tea', 'Back in a minute'],
      ['4', 'Focus', 'Gaming with blue headphones', 'Final round'],
      ['5', 'GG', 'Holding a GG sign overhead', 'Well played!'],
      ['6', 'Noted', 'Writing with a green pen', 'Saving that tip']
    ]
  ].map((pack, i) => pack.map(([file, title, alt, example]) => ({
    src: 'IMG/web/emotes/' + (i + 1) + '-' + file + '.webp',
    title,
    alt,
    example
  })));

  const page = find('#view-emotes');
  const stage = find('#ec-stage');
  const packsEl = find('#ec-packs');
  const dotsEl = find('#ec-dots');
  const zoomBtn = find('#ec-zoom');
  const prevBtn = find('#ec-prev');
  const nextBtn = find('#ec-next');
  const carouselEl = find('#ec-carousel');
  const titleEl = find('#ec-title');
  const exEl = find('#ec-ex');
  const stripEl = find('#ec-strip');
  const darkSizes = [...document.querySelectorAll('#ec-dark-sizes img')];
  const lightSizes = [...document.querySelectorAll('#ec-light-sizes img')];
  const dlImg = find('#ec-dl-img');
  const llImg = find('#ec-ll-img');
  const chatEl = find('#ec-chat');
  const feedEl = find('#ec-feed');
  const comboBtn = find('#ec-combo');
  const themeBtn = find('#ec-theme');
  const formEl = find('#ec-form');
  const inputEl = find('#ec-input');
  if (!page || !stage || !packsEl || !carouselEl || !stripEl) return;

  const badgeSvg = {
    broad: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M2 4.5A1.5 1.5 0 0 1 3.5 3h6A1.5 1.5 0 0 1 11 4.5v1.6l2.4-1.5a.6.6 0 0 1 .9.5v5.8a.6.6 0 0 1-.9.5L11 9.9v1.6A1.5 1.5 0 0 1 9.5 13h-6A1.5 1.5 0 0 1 2 11.5v-7Z"/></svg>',
    vip: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 2 13.5 7.5 8 14 2.5 7.5 8 2Z"/></svg>',
    sub: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.5 4.2 13.6l.7-4.3-3.1-3 4.3-.6L8 1.8Z"/></svg>'
  };

  const saved = packs.map(() => 0);
  let packIndex = 0;
  let slots = [];
  let slotRels = [];
  let thumbs = [];

  function current() { return packs[packIndex][saved[packIndex]]; }

  function pushChat({badge = 'sub', user, color, text, srcs}) {
    const row = document.createElement('div');
    row.className = 'ec-row';
    const b = document.createElement('i');
    b.className = 'em-badge b-' + badge;
    b.innerHTML = badgeSvg[badge] || badgeSvg.sub;
    const u = document.createElement('b');
    u.style.color = color;
    u.textContent = user;
    const sp = document.createElement('span');
    sp.textContent = text;
    row.append(b, u, sp);
    srcs.forEach(src => {
      const im = new Image(24, 24);
      im.src = src;
      im.alt = '';
      im.draggable = false;
      row.append(im);
    });
    feedEl.append(row);
    while (feedEl.children.length > 4) feedEl.firstElementChild.remove();
  }

  function relOffset(index, active, n) {
    let diff = (index - active) % n;
    if (diff > Math.floor(n / 2)) diff -= n;
    if (diff < -Math.floor((n - 1) / 2)) diff += n;
    return diff;
  }

  function classForRel(rel) {
    if (rel === 0) return 'is-center';
    if (rel === -1) return 'is-prev';
    if (rel === 1) return 'is-next';
    if (rel === -2) return 'is-far-l';
    if (rel === 2) return 'is-far-r';
    return 'is-off';
  }

  function positionSlots(instant = false) {
    const active = saved[packIndex];
    const n = slots.length;
    slots.forEach((slot, i) => {
      const rel = relOffset(i, active, n);
      const prevRel = slotRels[i];
      const wrapped = prevRel !== undefined && Math.abs(rel - prevRel) > 2;
      const cls = classForRel(rel);

      if (instant || wrapped) {
        slot.style.transition = 'none';
        slot.className = 'ec-slot ' + cls;
        void slot.offsetWidth;
        slot.style.transition = '';
      } else {
        slot.className = 'ec-slot ' + cls;
      }
      slot.tabIndex = Math.abs(rel) <= 1 ? 0 : -1;
      slot.setAttribute('aria-current', rel === 0 ? 'true' : 'false');
      slotRels[i] = rel;
    });
  }

  function selectEmote(index, {post = true, instant = false} = {}) {
    const list = packs[packIndex];
    const safe = ((index % list.length) + list.length) % list.length;
    saved[packIndex] = safe;
    const item = list[safe];

    positionSlots(instant);
    thumbs.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === safe)));
    titleEl.textContent = item.title;
    exEl.textContent = item.example;
    zoomBtn.setAttribute('aria-label', 'Enlarge ' + item.title + ' emote');

    darkSizes.forEach(im => { im.src = item.src; });
    lightSizes.forEach(im => { im.src = item.src; });
    if (dlImg) dlImg.src = item.src;
    if (llImg) llImg.src = item.src;

    if (post) {
      pushChat({badge: 'broad', user: 'shafaex', color: '#bf94ff', text: item.example, srcs: [item.src]});
    }
  }

  function enlarge() {
    const item = current();
    const note = 'Pack ' + (packIndex + 1) + ' · ' + item.title;
    expand({...item, note}, delta => {
      move(delta, {post: false});
      enlarge();
    });
  }

  function selectPack(index, {post = false} = {}) {
    packIndex = index;
    page.dataset.pack = String(index + 1);
    Array.from(packsEl.children).forEach((btn, i) => {
      btn.setAttribute('aria-pressed', String(i === index));
    });

    const list = packs[index];
    slotRels = [];
    slots = list.map((item, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ec-slot is-off';
      btn.setAttribute('aria-label', item.title + ' — ' + item.alt);
      const im = new Image(210, 210);
      im.src = item.src;
      im.alt = '';
      im.draggable = false;
      btn.append(im);
      btn.addEventListener('click', () => {
        if (saved[packIndex] === i) enlarge();
        else selectEmote(i, {post: true});
      });
      return btn;
    });
    carouselEl.replaceChildren(...slots);

    thumbs = list.map((item, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ec-thumb';
      btn.setAttribute('aria-label', item.title);
      const im = new Image(24, 24);
      im.src = item.src;
      im.alt = '';
      im.draggable = false;
      btn.append(im);
      btn.addEventListener('click', () => selectEmote(i, {post: true}));
      return btn;
    });
    stripEl.replaceChildren(...thumbs);

    selectEmote(saved[index], {post, instant: true});
  }

  function move(delta, opts = {post: true}) {
    const count = packs[packIndex].length;
    selectEmote((saved[packIndex] + delta + count) % count, opts);
  }

  // Stage background dot switchers (Pack / Dark / Light / Alpha grid)
  const dotBtns = [...dotsEl.querySelectorAll('button[data-bg]')];
  dotBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      stage.classList.remove('surf-dark', 'surf-light', 'surf-grid');
      if (btn.dataset.bg !== 'pack') stage.classList.add('surf-' + btn.dataset.bg);
      dotBtns.forEach(x => x.setAttribute('aria-pressed', String(x === btn)));
    });
  });

  zoomBtn.addEventListener('click', enlarge);
  prevBtn.addEventListener('click', () => move(-1));
  nextBtn.addEventListener('click', () => move(1));

  // Keyboard navigation across the carousel (ignored while typing in chat input)
  page.addEventListener('keydown', event => {
    if (event.target.closest('.ec-form') || event.altKey || event.metaKey || event.ctrlKey) return;
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    if (packsEl.contains(event.target)) {
      selectPack((packIndex + delta + packs.length) % packs.length);
      packsEl.children[packIndex].focus();
    } else {
      move(delta);
    }
  });

  // Smooth horizontal touch swipe on mobile
  let swipeOrigin = null;
  carouselEl.addEventListener('touchstart', event => {
    swipeOrigin = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  carouselEl.addEventListener('touchcancel', () => { swipeOrigin = null; });
  carouselEl.addEventListener('touchend', event => {
    if (!swipeOrigin) return;
    const dx = event.changedTouches[0].clientX - swipeOrigin.clientX;
    const dy = event.changedTouches[0].clientY - swipeOrigin.clientY;
    swipeOrigin = null;
    if (Math.abs(dx) > Math.max(38, Math.abs(dy) * 1.15)) {
      move(dx > 0 ? -1 : 1);
    }
  }, {passive: true});

  // Stream Chat Lab controls
  comboBtn?.addEventListener('click', () => {
    const item = current();
    pushChat({badge: 'vip', user: 'you', color: '#4ade80', text: item.example, srcs: [item.src, item.src, item.src]});
  });
  themeBtn?.addEventListener('click', () => {
    const isLight = chatEl.dataset.chatTheme === 'light';
    chatEl.dataset.chatTheme = isLight ? 'dark' : 'light';
    themeBtn.textContent = isLight ? 'Light' : 'Dark';
  });
  formEl?.addEventListener('submit', event => {
    event.preventDefault();
    const item = current();
    const txt = inputEl ? inputEl.value.trim() : '';
    pushChat({badge: 'sub', user: 'you', color: '#4ade80', text: txt || item.example, srcs: [item.src]});
    if (inputEl) inputEl.value = '';
  });

  // Lazy initialize only when the visitor opens /emotes.
  function init() {
    if (page.hidden || packsEl.childElementCount) return;
    const covers = [3, 0, 3, 0];
    packs.forEach((pack, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ec-pk';
      const im = new Image(22, 22);
      im.src = pack[covers[i]].src;
      im.alt = '';
      im.draggable = false;
      const sp = document.createElement('span');
      sp.textContent = 'Pack ' + (i + 1);
      btn.append(im, sp);
      btn.addEventListener('click', () => selectPack(i, {post: true}));
      packsEl.append(btn);
    });
    selectPack(0, {post: false});
    pushChat({badge: 'vip', user: 'Cristiano Ronaldo', color: '#ffd166', text: 'Siuuuu!!', srcs: ['IMG/web/emotes/4-2.webp']});
    pushChat({badge: 'vip', user: 'Tasnim', color: '#f472b6', text: 'Cozy vibes in here', srcs: ['IMG/web/emotes/1-2.webp']});
    pushChat({badge: 'sub', user: 'Anonto', color: '#00d26a', text: 'Popcorn ready', srcs: ['IMG/web/emotes/1-3a.webp']});
    pushChat({badge: 'broad', user: 'shafaex', color: '#bf94ff', text: 'Hey everyone!', srcs: ['IMG/web/emotes/1-1.webp']});
  }

  window.addEventListener('portfolio:navigate', init);
  init();
})();
