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
      ['3', 'Tea', 'Taking a sip from a teacup', 'Morning, chat!'],
      ['4', 'Loading', 'A loading circle above a puzzled face', 'Still processing'],
      ['5', 'Peek', 'Peeking around a blue wall', 'Is it safe yet?'],
      ['6', 'Wave', 'Smiling and waving', 'Welcome back!'],
      ['7', 'Crown', 'Wearing a golden crown', 'That win was yours']
    ],
    [
      ['1', 'Hi', 'Waving with one hand raised', 'Hi from Dhaka!'],
      ['2', 'Hype', 'Cheering with blue and pink glow sticks', 'Let’s go!'],
      ['3', 'Heart', 'Smiling with a pink heart', 'Much love, chat'],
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
    src: 'assets/img/emotes/' + (i + 1) + '-' + file + '.webp', title, alt, example
  })));

  const page = find('#view-emotes');
  if (!page) return;
  const picker = find('.pack-picker');
  const grid = find('.emote-grid');
  const stage = find('.emote-stage');
  const art = find('.emote-art');
  const zoom = find('.emote-zoom');
  const dots = [...page.querySelectorAll('.emote-dot')];
  const chatCard = find('.chat-card');
  const chatThemeBtn = find('.chat-theme-btn');
  const scaleImgs = [...page.querySelectorAll('.chat-scale img')];
  const edit = find('.edit-chat');
  const form = find('.edit-line');
  const input = form.querySelector('input');
  const message = find('.chat-line span');
  const saved = packs.map(() => 0);
  let packIndex = 0;
  let customText = '';

  function current() { return packs[packIndex][saved[packIndex]]; }
  function renderMessage() {
    const typed = form.hidden ? customText : input.value.trim();
    message.textContent = typed || current().example;
  }

  function choice(name, image) {
    const button = document.createElement('button');
    button.type = 'button';
    const img = new Image();
    img.alt = '';
    img.draggable = false;
    img.src = image;
    const label = document.createElement('span');
    label.textContent = name;
    button.append(img, label);
    return button;
  }

  let arrival;
  function selectEmote(index) {
    saved[packIndex] = index;
    const item = current();
    Array.from(grid.children).forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === index));
    });
    art.alt = item.alt;
    art.src = item.src;
    zoom.setAttribute('aria-label', 'Enlarge ' + item.title + ' emote');
    find('.emote-caption strong').textContent = item.title;
    find('.emote-caption span').textContent = (index + 1) + ' / ' + packs[packIndex].length;
    find('.chat-line img').src = item.src;
    scaleImgs.forEach(img => { img.src = item.src; });
    renderMessage();
    arrival?.cancel();
    if (scrollLinkedHeader.matches && art.animate) {
      arrival = art.animate(
        [{transform: 'scale(.96)', opacity: .76}, {transform: 'scale(1)', opacity: 1}],
        {duration: 230, easing: 'cubic-bezier(.22,.8,.36,1)'}
      );
    }
  }

  function selectPack(index) {
    packIndex = index;
    page.dataset.pack = index + 1;
    Array.from(picker.children).forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === index));
    });
    grid.setAttribute('aria-label', 'Pack ' + (index + 1) + ' emotes');
    grid.replaceChildren(...packs[index].map((item, i) => {
      const button = choice(item.title, item.src);
      button.setAttribute('aria-label', item.title + ', ' + item.alt);
      button.addEventListener('click', () => {
        selectEmote(i);
        if (matchMedia('(max-width:800px)').matches && stage.getBoundingClientRect().top < 64) {
          const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
          stage.scrollIntoView({block: 'start', behavior: reduced ? 'instant' : 'smooth'});
        }
      });
      return button;
    }));
    selectEmote(saved[index]);
  }

  function move(delta) {
    const count = packs[packIndex].length;
    selectEmote((saved[packIndex] + delta + count) % count);
  }

  function enlarge() {
    const note = 'Pack ' + (packIndex + 1) + ' · ' + find('.emote-caption span').textContent;
    expand({...current(), note}, delta => { move(delta); enlarge(); });
  }
  zoom.addEventListener('click', enlarge);
  find('.emote-prev').addEventListener('click', () => move(-1));
  find('.emote-next').addEventListener('click', () => move(1));

  // Stage background switcher (Pack tint, Dark, Light or Transparency grid)
  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      const bg = dot.dataset.bg || 'pack';
      stage.classList.remove('surf-dark', 'surf-light', 'surf-grid');
      if (bg !== 'pack') stage.classList.add('surf-' + bg);
      dots.forEach(d => d.setAttribute('aria-pressed', String(d === dot)));
    });
  });

  // Dark / Light Twitch chat preview toggle
  if (chatThemeBtn && chatCard) {
    chatThemeBtn.addEventListener('click', () => {
      const next = chatCard.dataset.chatSurface === 'light' ? 'dark' : 'light';
      chatCard.dataset.chatSurface = next;
      const isLight = next === 'light';
      chatThemeBtn.textContent = isLight ? 'Dark chat' : 'Light chat';
      chatThemeBtn.setAttribute('aria-pressed', String(isLight));
    });
  }

  page.addEventListener('keydown', event => {
    if (event.target.closest('.chat-demo') || event.altKey || event.metaKey || event.ctrlKey) return;
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    if (picker.contains(event.target)) {
      selectPack((packIndex + delta + packs.length) % packs.length);
      picker.children[packIndex].focus();
    } else {
      move(delta);
      if (grid.contains(event.target)) grid.children[saved[packIndex]].focus();
    }
  });

  let origin;
  stage.addEventListener('touchstart', event => {
    origin = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  stage.addEventListener('touchcancel', () => { origin = null; });
  stage.addEventListener('touchend', event => {
    if (!origin) return;
    const dx = event.changedTouches[0].clientX - origin.clientX;
    const dy = event.changedTouches[0].clientY - origin.clientY;
    if (Math.abs(dx) > Math.max(42, Math.abs(dy))) {
      if (event.cancelable) event.preventDefault();
      move(dx > 0 ? -1 : 1);
    }
    origin = null;
  }, {passive: false});

  edit.addEventListener('click', () => {
    input.value = customText || current().example;
    form.hidden = false;
    edit.hidden = true;
    input.focus();
    input.select();
  });
  function finish(text) {
    customText = text;
    form.hidden = true;
    edit.hidden = false;
    renderMessage();
    edit.focus({preventScroll: true});
  }
  input.addEventListener('input', renderMessage);
  form.addEventListener('submit', event => { event.preventDefault(); finish(input.value.trim()); });
  form.addEventListener('keydown', event => { if (event.key === 'Escape') finish(customText); });
  find('.reset-chat').addEventListener('click', () => finish(''));

  // Load only the cover art until the visitor opens the collection.
  function init() {
    if (page.hidden || picker.childElementCount) return;
    packs.forEach((pack, i) => {
      const button = choice('Pack ' + (i + 1), pack[[3, 0, 3, 0][i]].src);
      button.addEventListener('click', () => selectPack(i));
      picker.append(button);
    });
    selectPack(0);
  }
  window.addEventListener('portfolio:navigate', init);
  init();
})();
