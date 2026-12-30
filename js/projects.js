'use strict';

(() => {
  const project = find('#rydeksa');
  const device = find('.ryde-device');
  const track = find('.ryde-track');
  const picker = find('.ryde-picker');
  const caption = find('.ryde-caption');
  const screens = [
    ['map', 'map', 'Choose a destination', 'Search for a drop-off point or find it on the map of Riyadh.', track.firstElementChild.alt],
    ['pickup', 'pin', 'Set your pickup', 'Check the route and choose a pickup time, now or later.', 'Pickup and destination fields with a route and scheduling option'],
    ['vehicle', 'car', 'Choose a vehicle', 'Compare sedans and SUVs and check the estimated fare.', 'Premium sedan and SUV choices with the estimated fare'],
    ['booking', 'receipt', 'Review the booking', 'Choose who’s riding and book a single trip or an hourly ride.', 'Booking details with rider and trip type options'],
    ['guests', 'team', 'Book for a guest', 'Arrange a ride for a colleague or guest and track their trip.', 'Manage Trips screen for rides booked on behalf of others'],
    ['saved', 'bookmark', 'Save a place', 'Keep home, work and frequent destinations handy for next time.', 'Saved Places with home, work and recent destinations']
  ].map(([file, icon, title, copy, alt], index) => {
    const image = index ? new Image(600, 1298) : track.firstElementChild;
    image.alt = alt;
    image.draggable = false;
    if (index) track.append(image);
    const button = document.createElement('button');
    button.setAttribute('aria-label', title);
    button.innerHTML = '<svg aria-hidden="true"><use href="#i-' + icon + '"/></svg>';
    picker.append(button);
    // Stack descriptions in one grid cell so changing screens never moves the controls.
    const description = document.createElement('div');
    const heading = document.createElement('h3');
    const detail = document.createElement('p');
    heading.textContent = title;
    detail.textContent = copy;
    description.append(heading, detail);
    description.setAttribute('aria-hidden', 'true');
    caption.append(description);
    return {image, button, description, src:'assets/img/rydeksa/' + file + '.webp'};
  });
  const progress = document.createElement('div');
  progress.className = 'ryde-progress';
  progress.setAttribute('aria-hidden', 'true');
  const number = n => String(n).padStart(2, '0');
  progress.dataset.total = number(screens.length);
  progress.append(document.createElement('span'));
  caption.before(progress);
  initTour({project, device, picker, track, screens, update(screen, index) {
    progress.dataset.current = number(index + 1);
    progress.style.setProperty('--progress', (index + 1) / screens.length);
    screens.forEach(({description}) => description.setAttribute('aria-hidden', description !== screen.description));
  }});
})();

(() => {
  const project = find('.veggie');
  const stage = find('#veggie-stage');
  const mac = find('#vv-mac');
  const iphone = find('#vv-iphone');
  const iphoneTrack = find('#vv-iphone-track');
  const urlEl = find('#vv-url');
  const device = find('.veggie-preview');
  const picker = find('.veggie-picker');
  const track = find('.veggie-track');
  if (!project || !device || !picker || !track) return;

  const mobileShots = [...project.querySelectorAll('.vv-m-shot')];
  const urls = [
    'orderveggievan.netlify.app',
    'orderveggievan.netlify.app/products',
    'orderveggievan.netlify.app/basket'
  ];
  const screens = [...track.children].map((image, index) => {
    image.draggable = false;
    return {image, button:picker.children[index], src:image.src};
  });

  // Preload mobile companion screenshots when Projects view opens so switching is instant.
  function preloadMobile() {
    if (project.closest('[hidden]')) return;
    mobileShots.forEach(img => { img.loading = 'eager'; });
  }
  window.addEventListener('portfolio:navigate', preloadMobile);
  preloadMobile();

  let currentIdx = 0;
  initTour({project, device, picker, track, companion: iphoneTrack, screens, update(screen, index) {
    currentIdx = index;
    picker.style.setProperty('--step', index);
    if (urlEl) urlEl.textContent = urls[index] || urls[0];
  }});

  // Clicking the iPhone cycles cleanly to the next synchronized page.
  iphone?.addEventListener('click', () => {
    const next = (currentIdx + 1) % screens.length;
    picker.children[next]?.click();
  });

  // Crisp GPU-only cursor parallax on desktop hover pointers.
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const motionOk = matchMedia('(prefers-reduced-motion: no-preference)');
  if (stage && mac && iphone) {
    stage.addEventListener('pointerenter', () => {
      if (finePointer.matches && motionOk.matches) stage.classList.add('is-hover');
    });
    stage.addEventListener('pointermove', e => {
      if (!finePointer.matches || !motionOk.matches) return;
      const r = stage.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
      mac.style.transform = `translate3d(${(-nx * 4.5).toFixed(1)}px, ${(-ny * 3.5).toFixed(1)}px, 0)`;
      iphone.style.transform = `translate3d(${(nx * 8.5).toFixed(1)}px, ${(ny * 6.5).toFixed(1)}px, 0)`;
    });
    stage.addEventListener('pointerleave', () => {
      stage.classList.remove('is-hover');
      mac.style.transform = '';
      iphone.style.transform = '';
    });
  }
})();

// Both tours share one gesture model. The phone and the browser are
// independent, including during a fast swipe or a change of page.
function initTour({project, device, picker, track, companion = null, screens, update}) {
  screens.forEach(({button}, index) => button.onclick = () => select(index));
  const last = screens.length - 1;
  let active = -1;
  let target = 0;
  let drag = null;
  let suppressClick = false;
  let motion = null;
  let companionMotion = null;
  let pending = null;
  let width = 0;

  function describe(index) {
    if (index === active) return;
    active = index;
    const screen = screens[index];
    screens.forEach(({button, image}, i) => {
      button.setAttribute('aria-pressed', i === index);
      image.setAttribute('aria-hidden', i !== index);
    });
    const action = index === last ? 'Restart preview' : 'Show next screen';
    device.setAttribute('aria-label', screen.image.alt + '. ' + action);
    update(screen, index);
  }

  // No slide recycling or status-bar overlays. Each original occupies one
  // permanent screen width, with only the enclosing strip moving.
  // WebKit rounds the reference box of percentage transforms. Use the
  // actual fractional width so the last image aligns as closely as the first.
  const transform = position => 'translate3d(' + (-width * position) + 'px,0,0)';
  const companionTransform = position => 'translate3d(' + (-position * 100) + '%,0,0)';
  const clamp = n => Math.max(0, Math.min(last, n));
  function position() {
    const matrix = getComputedStyle(track).transform;
    return matrix === 'none' || !width ? 0 : clamp(-new DOMMatrixReadOnly(matrix).m41 / width);
  }
  function stop() {
    motion?.cancel();
    motion = null;
    companionMotion?.cancel();
    companionMotion = null;
  }
  function settle(from, speed = 0) {
    stop();
    track.style.transform = transform(target);
    if (companion) companion.style.transform = companionTransform(target);
    const delta = target - from;
    if (!scrollLinkedHeader.matches || !track.animate || Math.abs(delta) < .001) {
      describe(target);
      return;
    }
    // A direct non-adjacent jump cross-settles crisply on both desktop and companion.
    if (Math.abs(delta) > 1.05) {
      describe(target);
      motion = track.animate([{opacity:.82}, {opacity:1}], {duration:170, easing:'ease-out'});
      if (companion) companionMotion = companion.animate([{opacity:.82}, {opacity:1}], {duration:170, easing:'ease-out'});
    } else {
      const flick = Math.max(0, Math.sign(delta) * speed);
      const duration = 220 + 135 * Math.sqrt(Math.abs(delta)) - Math.min(80, flick * 80);
      const opts = {duration, easing:'cubic-bezier(.22, 1, .36, 1)'};
      motion = track.animate([{transform:transform(from)}, {transform:transform(target)}], opts);
      if (companion) companionMotion = companion.animate([{transform:companionTransform(from)}, {transform:companionTransform(target)}], opts);
      // Change the label at the same halfway point used during direct dragging.
      const running = motion;
      const sync = () => {
        if (motion !== running) return;
        const progress = running.effect.getComputedTiming().progress ?? (running.playState === 'finished' ? 1 : 0);
        describe(Math.round(from + delta * progress));
        if (progress < 1) requestAnimationFrame(sync);
      };
      requestAnimationFrame(sync);
    }
    motion.onfinish = event => {
      if (motion !== event.target) return;
      motion = null;
      companionMotion = null;
      describe(target);
    };
  }

  // Start loading on entry to Projects. No delayed selection callback can
  // take over a later gesture or run after the user has left the page.
  function preload() {
    screens.forEach(screen => {
      const {image, src} = screen;
      if (screen.ready || screen.loading) return;
      screen.loading = true;
      image.loading = 'eager';
      image.onload = async () => {
        try { await image.decode?.(); } catch { /* Already loaded. */ }
        screen.ready = !!image.naturalWidth;
        screen.loading = false;
        if (screen.ready && screens[pending] === screen) select(pending);
      };
      image.onerror = () => {
        screen.loading = false;
        if (screens[pending] === screen) pending = null;
      };
      if (!image.src || (image.complete && !image.naturalWidth)) image.src = src;
      if (image.complete && image.naturalWidth) image.onload();
    });
  }
  function select(index) {
    index = clamp(index);
    if (drag) cancel();
    pending = null;
    if (!screens[index].ready) {
      pending = index;
      preload();
      return;
    }
    const from = position();
    target = index;
    settle(from);
  }
  project.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('a')) return;
    const keys = {ArrowLeft:target - 1, ArrowRight:target + 1, Home:0, End:last};
    if (picker.contains(event.target) && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      const columns = getComputedStyle(picker).gridTemplateColumns.split(' ').length;
      if (columns >= screens.length) return;
      // After a swipe the focused button may differ from the displayed screen.
      const focused = screens.findIndex(screen => screen.button === event.target);
      keys.ArrowUp = focused - columns;
      keys.ArrowDown = focused + columns;
    }
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    select(keys[event.key]);
    if (picker.contains(event.target)) screens[clamp(keys[event.key])].button.focus({preventScroll:true});
  });
  device.addEventListener('click', event => {
    if (!event.detail || !suppressClick) select(target === last ? 0 : target + 1);
    suppressClick = false;
  });

  function cancel() {
    if (!drag) return;
    suppressClick = true;
    if (drag.horizontal) settle(drag.position);
    drag = null;
  }
  device.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return cancel();
    if (event.button !== 0 || !width) return;
    suppressClick = false;
    pending = null;
    drag = {id:event.pointerId, x:event.clientX, y:event.clientY,
      lastX:event.clientX, time:event.timeStamp, velocity:0};
    device.setPointerCapture?.(event.pointerId);
  });
  function follow(event) {
    if (event.pointerId !== drag?.id) return;
    const dx = drag.x - event.clientX;
    if (!drag.horizontal) {
      const dy = drag.y - event.clientY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.2) return cancel();
      suppressClick = drag.horizontal = true;
      drag.width = width;
      drag.origin = position();
      drag.start = Math.round(drag.origin);
      stop();
      target = drag.start;
    }
    const elapsed = Math.max(1, event.timeStamp - drag.time);
    const speed = (drag.lastX - event.clientX) / elapsed;
    drag.velocity += (speed - drag.velocity) * (1 - Math.exp(-elapsed / 35));
    drag.lastX = event.clientX;
    drag.time = event.timeStamp;
    const neighbor = screens[drag.start + Math.sign(dx)];
    const fraction = neighbor?.ready ? Math.max(-1, Math.min(1, dx / drag.width)) : 0;
    drag.position = clamp(Math.max(drag.start - 1, Math.min(drag.start + 1, drag.origin + fraction)));
    if (scrollLinkedHeader.matches) {
      track.style.transform = transform(drag.position);
      if (companion) companion.style.transform = companionTransform(drag.position);
      describe(Math.round(drag.position));
    }
  }
  device.addEventListener('pointermove', follow);
  device.addEventListener('pointerup', event => {
    follow(event);
    if (event.pointerId !== drag?.id) return;
    const {horizontal, position, start, velocity, x, width} = drag;
    drag = null;
    if (!horizontal) return;
    const dx = x - event.clientX;
    const flick = Math.abs(velocity) > .4 && Math.abs(dx) >= 14;
    const advance = flick ? dx * velocity > 0 : Math.abs(dx) > width * .32;
    const destination = clamp(start + Math.sign(dx));
    target = advance && screens[destination].ready ? destination : start;
    settle(position, velocity);
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    device.addEventListener(type, event => { if (event.pointerId === drag?.id) cancel(); });
  }
  window.addEventListener('blur', cancel);
  function reset() {
    drag = null;
    pending = null;
    stop();
    width = track.getBoundingClientRect().width;
    if (project.closest('[hidden]')) target = 0;
    else preload();
    track.style.transform = transform(target);
    if (companion) companion.style.transform = companionTransform(target);
    describe(target);
  }
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width !== width) reset();
  }).observe(track);
  window.addEventListener('portfolio:navigate', reset);
  scrollLinkedHeader.addEventListener('change', reset);
  reset();
}

// On YouTube: Apple TV+ Solo Cinema Stage with seamless silent hover preview & lazy inline playback.
(() => {
  const cinema = find('.cinema');
  if (!cinema) return;
  const stage = cinema.querySelector('.yt-stage');
  const media = cinema.querySelector('.yt-media');
  const slides = [...cinema.querySelectorAll('.yt-slide')];
  const chBtns = [...cinema.querySelectorAll('.yt-ch-btn')];
  const dotsWrap = cinema.querySelector('.yt-dots');
  const copyEl = cinema.querySelector('.yt-copy');
  const idxEl = cinema.querySelector('.yt-idx');
  const durEl = cinema.querySelector('.yt-dur');
  const titleEl = cinema.querySelector('.yt-title');
  const descEl = cinema.querySelector('.yt-desc');
  const playBtn = cinema.querySelector('.yt-play-btn');
  const playLabel = cinema.querySelector('.yt-play-label');
  const extLink = cinema.querySelector('.yt-ext-btn');
  const prevBtn = cinema.querySelector('.yt-arrow.prev');
  const nextBtn = cinema.querySelector('.yt-arrow.next');
  const mobPrevBtn = cinema.querySelector('.yt-mob-btn.prev');
  const mobNextBtn = cinema.querySelector('.yt-mob-btn.next');
  const upNextBtn = cinema.querySelector('.yt-next-pill');
  const upNextThumb = cinema.querySelector('.yt-next-thumb');
  const upNextTitle = cinema.querySelector('.yt-next-title');
  const playerHost = cinema.querySelector('.yt-player-host');
  const closeBtn = cinema.querySelector('.yt-close-player');

  const motionOk = matchMedia('(prefers-reduced-motion: no-preference)');
  const items = slides.map(slide => ({
    slide,
    video: slide.querySelector('.yt-hover-video'),
    thumb: slide.querySelector('.yt-frame')?.getAttribute('src') || '',
    id: slide.dataset.video,
    title: slide.dataset.title,
    desc: slide.dataset.desc,
    channel: slide.dataset.channel,
    dur: slide.dataset.dur,
    cta: slide.dataset.cta || 'Watch Now'
  }));

  // Ensure every hover preview video is strictly silent and mobile-safe.
  items.forEach(({video}) => {
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = true;
  });

  // Build chapter dots with hover thumbnail previews.
  const dots = items.map((item, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'yt-dot' + (i === 0 ? ' is-active' : '');
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    btn.setAttribute('aria-label', `${item.title} (${item.channel}, ${item.dur})`);
    const pop = document.createElement('span');
    pop.className = 'yt-dot-pop';
    pop.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img');
    img.src = item.thumb;
    img.alt = '';
    img.loading = 'lazy';
    const strong = document.createElement('strong');
    strong.textContent = item.title;
    const meta = document.createElement('span');
    const ch = document.createElement('em');
    ch.textContent = item.channel;
    const dur = document.createElement('em');
    dur.textContent = item.dur;
    meta.append(ch, dur);
    pop.append(img, strong, meta);
    btn.append(pop);
    btn.addEventListener('click', () => select(i));
    dotsWrap.append(btn);
    return btn;
  });

  let current = 0;
  let player = null;
  let inView = false;

  function isStageNearView() {
    if (cinema.closest('[hidden]')) return false;
    const rect = stage.getBoundingClientRect();
    return rect.width > 0 && rect.bottom > -260 && rect.top < innerHeight + 260;
  }

  function pauseAllAmbient(hide = false) {
    items.forEach(({slide, video}) => {
      if (!video) return;
      video.pause();
      if (hide) slide.classList.remove('is-video-live');
    });
  }

  function syncAmbientVideo() {
    const active = items[current];
    const shouldPlay =
      motionOk.matches &&
      !document.hidden &&
      !cinema.closest('[hidden]') &&
      (inView || isStageNearView()) &&
      !stage.classList.contains('is-playing') &&
      !!active?.video;

    items.forEach(({slide, video}, i) => {
      if (!video) return;
      if (i !== current || !shouldPlay) {
        video.pause();
        if (!motionOk.matches) slide.classList.remove('is-video-live');
      }
    });

    if (!shouldPlay) return;
    const {slide, video} = active;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = true;

    const reveal = () => {
      if (items[current]?.video === video && !stage.classList.contains('is-playing') && motionOk.matches) {
        slide.classList.add('is-video-live');
      }
    };
    if (video.readyState >= 2 && !video.paused) {
      reveal();
      return;
    }
    video.addEventListener('playing', reveal, {once: true});
    const promise = video.play();
    if (promise?.catch) promise.catch(() => { video.removeEventListener('playing', reveal); });
  }

  function stopPlayer() {
    player?.remove();
    player = null;
    closeBtn.hidden = true;
    stage.classList.remove('is-playing');
    syncAmbientVideo();
  }

  function playCurrent() {
    const item = items[current];
    if (!item) return;
    if (localFile) {
      window.open('https://www.youtube.com/watch?v=' + item.id, '_blank', 'noopener,noreferrer');
      return;
    }
    pauseAllAmbient(false);
    const bounds = stage.getBoundingClientRect();
    if (bounds.top < 84 || bounds.bottom > innerHeight) {
      stage.scrollIntoView({block: 'nearest', behavior: scrollLinkedHeader.matches ? 'smooth' : 'instant'});
    }
    player?.remove();
    player = null;
    const frame = document.createElement('iframe');
    frame.title = item.title + ' on YouTube';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = `https://www.youtube-nocookie.com/embed/${item.id}?playsinline=1&rel=0&autoplay=1`;
    frame.onload = () => {
      if (frame !== player) return;
      frame.classList.add('ready');
    };
    player = frame;
    playerHost.replaceChildren(frame);
    closeBtn.hidden = false;
    stage.classList.add('is-playing');
  }

  function select(index, animate = true, dir = '') {
    player?.remove();
    player = null;
    closeBtn.hidden = true;
    stage.classList.remove('is-playing');
    const prevIndex = current;
    current = (index + items.length) % items.length;
    const item = items[current];
    const nextItem = items[(current + 1) % items.length];

    items.forEach(({slide}, i) => {
      slide.classList.remove('is-enter-next', 'is-enter-prev');
      const active = i === current;
      slide.classList.toggle('is-active', active);
      if (active && animate && dir && i !== prevIndex && motionOk.matches) {
        void slide.offsetWidth;
        slide.classList.add(dir === 'prev' ? 'is-enter-prev' : 'is-enter-next');
      }
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === current);
      dot.setAttribute('aria-selected', i === current ? 'true' : 'false');
    });
    chBtns.forEach(btn => btn.classList.toggle('is-active', btn.dataset.ch === item.channel));

    idxEl.textContent = `${current + 1} / ${items.length}`;
    durEl.textContent = item.dur;
    titleEl.textContent = item.title;
    descEl.textContent = item.desc;
    playLabel.textContent = item.cta;
    extLink.href = 'https://www.youtube.com/watch?v=' + item.id;
    upNextThumb.src = nextItem.thumb;
    upNextTitle.textContent = nextItem.title;

    if (animate && motionOk.matches) {
      copyEl.classList.remove('is-swapping');
      void copyEl.offsetWidth;
      copyEl.classList.add('is-swapping');
    }
    syncAmbientVideo();
  }

  // Auto-play/pause the ambient loop smoothly when entering or leaving the viewport.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      inView = !!entries[0]?.isIntersecting;
      syncAmbientVideo();
    }, {rootMargin: '260px 0px'}).observe(stage);
  } else {
    inView = true;
  }

  // Channel switcher jumps to that channel or cycles through its videos.
  chBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const ch = btn.dataset.ch;
      const matches = items.map((it, i) => it.channel === ch ? i : -1).filter(i => i >= 0);
      const pos = matches.indexOf(current);
      select(pos >= 0 ? matches[(pos + 1) % matches.length] : matches[0]);
    });
  });

  prevBtn.addEventListener('click', () => select(current - 1, true, 'prev'));
  nextBtn.addEventListener('click', () => select(current + 1, true, 'next'));
  mobPrevBtn?.addEventListener('click', () => select(current - 1, true, 'prev'));
  mobNextBtn?.addEventListener('click', () => select(current + 1, true, 'next'));
  upNextBtn.addEventListener('click', () => select(current + 1, true, 'next'));
  playBtn.addEventListener('click', playCurrent);
  closeBtn.addEventListener('click', () => {
    stopPlayer();
    playBtn.focus({preventScroll: true});
  });

  // Keyboard & horizontal touch swipe support (clicking video backdrop also plays).
  stage.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); select(current + 1, true, 'next'); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); select(current - 1, true, 'prev'); }
    else if (e.key === 'Escape' && stage.classList.contains('is-playing')) {
      e.preventDefault();
      stopPlayer();
      playBtn.focus({preventScroll: true});
    }
  });

  let swipeStart = null;
  let swiped = false;
  stage.addEventListener('pointerdown', e => {
    if (stage.classList.contains('is-playing') || e.target.closest('button, a')) return;
    swipeStart = {x: e.clientX, y: e.clientY};
    swiped = false;
  });
  stage.addEventListener('pointerup', e => {
    if (!swipeStart) return;
    const dx = e.clientX - swipeStart.x;
    const dy = e.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      swiped = true;
      select(dx < 0 ? current + 1 : current - 1, true, dx < 0 ? 'next' : 'prev');
    }
  });
  stage.addEventListener('pointercancel', () => { swipeStart = null; });
  media.addEventListener('click', e => {
    if (swiped || e.target.closest('button, a') || stage.classList.contains('is-playing')) {
      swiped = false;
      return;
    }
    playCurrent();
  });

  window.addEventListener('portfolio:navigate', () => {
    player?.remove();
    player = null;
    closeBtn.hidden = true;
    stage.classList.remove('is-playing');
    if (cinema.closest('[hidden]')) {
      inView = false;
      pauseAllAmbient(false);
    } else {
      requestAnimationFrame(syncAmbientVideo);
    }
  });
  window.addEventListener('pagehide', () => {
    player?.remove();
    player = null;
    closeBtn.hidden = true;
    stage.classList.remove('is-playing');
    pauseAllAmbient(false);
  });
  document.addEventListener('visibilitychange', syncAmbientVideo);
  motionOk.addEventListener('change', syncAmbientVideo);
  window.addEventListener('touchstart', syncAmbientVideo, {once: true, passive: true});

  select(0, false);
})();

// Emotes for Twitch: Live Randomized Character Stage & Realistic Twitch Stream Chat
(() => {
  const card = find('#twitch-emotes');
  if (!card) return;
  const castEl = find('#em-cast');
  const feedEl = find('#em-feed');
  const floatsEl = find('#em-floats');
  const bubbleEl = find('#em-bubble');
  const bImgEl = find('#em-bimg');
  const bTxtEl = find('#em-btxt');
  const comboEl = find('#em-combo');
  const formEl = find('#em-form');
  const inputEl = find('#em-input');
  const viewsEl = find('#em-views');
  if (!castEl || !feedEl || !floatsEl || !bubbleEl) return;

  const motionOk = matchMedia('(prefers-reduced-motion: no-preference)');
  const charBtns = [...castEl.querySelectorAll('.em-char')];
  const emoteSrc = key => 'assets/img/emotes/' + key + '.webp';

  // Full catalog across all 4 characters so every emote randomizes naturally and describes what it's doing.
  const catalog = [
    // Character 0 (Pack 4)
    {key: '4-1', charIdx: 0, action: 'Saying hey to chat', chat: 'Hey everyone!'},
    {key: '4-2', charIdx: 0, action: 'Fired up for round 2', chat: 'Time for a rematch'},
    {key: '4-3', charIdx: 0, action: 'Sipping purple boba', chat: 'Back in a minute'},
    {key: '4-4', charIdx: 0, action: 'Locked in on the game', chat: 'Final round focus'},
    {key: '4-5', charIdx: 0, action: 'Calling GG', chat: 'GG well played!'},
    {key: '4-6', charIdx: 0, action: 'Taking quick notes', chat: 'Saving that tip'},
    // Character 1 (Pack 1)
    {key: '1-1', charIdx: 1, action: 'Waving hello', chat: 'Hey chat!'},
    {key: '1-2', charIdx: 1, action: 'Getting cozy', chat: 'Ready for a cozy stream'},
    {key: '1-3', charIdx: 1, action: '3D movie mode', chat: 'This is gonna be good'},
    {key: '1-4', charIdx: 1, action: 'Giving a thumbs up', chat: 'Nice one!'},
    {key: '1-5', charIdx: 1, action: 'Sipping bubble tea', chat: 'Tea break?'},
    {key: '1-6', charIdx: 1, action: 'Powered up!', chat: 'One more try!'},
    {key: '1-7', charIdx: 1, action: 'Jotting down tips', chat: 'Writing that down'},
    {key: '1-3a', charIdx: 1, action: 'Grabbing popcorn', chat: 'Popcorn ready'},
    {key: '1-7a', charIdx: 1, action: 'Watching on mobile', chat: 'Lurking from phone'},
    // Character 2 (Pack 3)
    {key: '3-1', charIdx: 2, action: 'Waving hi', chat: 'Hi from Dhaka!'},
    {key: '3-2', charIdx: 2, action: 'Cheering with glow sticks', chat: 'Let’s gooo!'},
    {key: '3-3', charIdx: 2, action: 'Sending love', chat: 'Much love chat'},
    {key: '3-4', charIdx: 2, action: 'Holding up GG', chat: 'What a game'},
    {key: '3-5', charIdx: 2, action: 'Celebrating the win', chat: 'We did it!'},
    {key: '3-6', charIdx: 2, action: 'Taking a quick nap', chat: 'Goodnight everyone'},
    // Character 3 (Pack 2)
    {key: '2-1', charIdx: 3, action: 'Hugging a heart', chat: 'Thanks for the support'},
    {key: '2-2', charIdx: 3, action: 'Wait, what happened?', chat: 'Wait what just happened'},
    {key: '2-3', charIdx: 3, action: 'Sipping warm tea', chat: 'Morning chat!'},
    {key: '2-4', charIdx: 3, action: 'Brain still loading', chat: 'Still processing that'},
    {key: '2-5', charIdx: 3, action: 'Peeking into chat', chat: 'Is it safe yet?'},
    {key: '2-6', charIdx: 3, action: 'Welcoming chat back', chat: 'Welcome back!'},
    {key: '2-7', charIdx: 3, action: 'Wearing the crown', chat: 'Crown earned easy'}
  ];

  const byChar = [0, 1, 2, 3].map(i => catalog.filter(c => c.charIdx === i));
  const byKey = Object.fromEntries(catalog.map(c => [c.key, c]));

  const chatters = [
    {badge: 'vip', user: 'Tasnim', color: '#f472b6'},
    {badge: 'vip', user: 'Cristiano Ronaldo', color: '#ffd166'},
    {badge: 'verified', user: 'Hiring Manager', color: '#7dd3fc'},
    {badge: 'mod', user: 'Anonto', color: '#00d26a'},
    {badge: 'mod', user: 'Kishor', color: '#56ccf2'},
    {badge: 'sub', user: 'Zarif', color: '#bf94ff'},
    {badge: 'sub', user: 'Rohan', color: '#ff7b89'},
    {badge: 'sub', user: 'Rabby', color: '#7dd3fc'},
    {badge: 'sub', user: 'Sadid', color: '#fda4af'},
    {badge: 'vip', user: 'Mahi', color: '#c4b5fd'},
    {badge: 'sub', user: 'Taseen', color: '#6ee7b7'},
    {badge: 'mod', user: 'Tahmid', color: '#fbbf24'},
    {badge: 'sub', user: 'Azleen', color: '#60a5fa'},
    {badge: 'vip', user: 'Murtaza Qizilbash', color: '#93c5fd'},
    {badge: 'sub', user: 'Kaavish', color: '#a78bfa'},
    {badge: 'vip', user: 'Mbappe', color: '#38bdf8'},
    {badge: 'vip', user: 'Bellingham', color: '#fde047'}
  ];

  const currentKeys = ['4-1', '1-4', '3-4', '2-1'];

  const badgeSvg = {
    broad: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M2 4.5A1.5 1.5 0 0 1 3.5 3h6A1.5 1.5 0 0 1 11 4.5v1.6l2.4-1.5a.6.6 0 0 1 .9.5v5.8a.6.6 0 0 1-.9.5L11 9.9v1.6A1.5 1.5 0 0 1 9.5 13h-6A1.5 1.5 0 0 1 2 11.5v-7Z"/></svg>',
    mod: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M12.8 2.2 13.8 3.2 7.4 9.6 9 11.2 7.8 12.4 6.2 10.8 4.4 12.6 3.4 11.6 5.2 9.8 3.6 8.2 4.8 7 6.4 8.6 12.8 2.2Z"/></svg>',
    vip: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 2 13.5 7.5 8 14 2.5 7.5 8 2Z"/></svg>',
    sub: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.5 4.2 13.6l.7-4.3-3.1-3 4.3-.6L8 1.8Z"/></svg>',
    verified: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M6.4 11.8 3.1 8.5l1.2-1.2 2.1 2.1 5.3-5.3 1.2 1.2-6.5 6.5Z"/></svg>'
  };

  let lastEmote = byKey['3-4'];
  let lastChatter = 0;
  let combo = 0;
  let lastUserKey = '';
  let comboTimer = 0;
  let reactTimer = 0;
  let ambientTimer = 0;
  let viewsTimer = 0;
  let viewers = 1714 + Math.floor(Math.random() * 58);
  let viewerDrift = 1;
  let userPauseUntil = 0;
  let inView = false;

  function paintViews() {
    if (viewsEl) viewsEl.textContent = viewers.toLocaleString('en-US') + ' views';
  }
  function nudgeViews(minDelta, maxDelta) {
    const step = minDelta + Math.floor(Math.random() * (maxDelta - minDelta + 1));
    viewers = Math.max(1580, Math.min(1940, viewers + step));
    paintViews();
  }
  paintViews();

  function makeBadge(type) {
    const b = document.createElement('i');
    b.className = 'em-badge b-' + type;
    b.innerHTML = badgeSvg[type] || badgeSvg.sub;
    return b;
  }

  function maxRows() {
    const w = card.getBoundingClientRect().width || Math.min(innerWidth - 32, 1024);
    return w <= 665 ? 3 : 5;
  }

  function pushChat(msg) {
    const row = document.createElement('div');
    row.className = 'em-msg';
    const user = document.createElement('b');
    user.style.color = msg.color;
    user.textContent = msg.user;
    const text = document.createElement('span');
    text.textContent = msg.text;
    const img = new Image(22, 22);
    img.src = emoteSrc(msg.key);
    img.alt = '';
    img.draggable = false;
    row.append(makeBadge(msg.badge || 'sub'), user, text, img);
    feedEl.append(row);
    const limit = maxRows();
    while (feedEl.children.length > limit) feedEl.firstElementChild.remove();
  }

  function spawnFloaters(key, count = 3) {
    if (!motionOk.matches) return;
    for (let i = 0; i < count; i++) {
      const img = new Image(30, 30);
      img.src = emoteSrc(key);
      img.alt = '';
      img.className = 'em-floater';
      img.style.left = (48 + (Math.random() - 0.5) * 48).toFixed(1) + '%';
      img.style.setProperty('--dx', ((Math.random() - 0.5) * 32).toFixed(0) + 'px');
      img.style.animationDelay = (i * 75) + 'ms';
      floatsEl.append(img);
      setTimeout(() => img.remove(), 1200 + i * 75);
    }
  }

  function positionBubble(charIdx) {
    const btn = charBtns[charIdx];
    const row = bubbleEl.parentElement;
    if (!btn || !row) return;
    const rowRect = row.getBoundingClientRect();
    const castRect = castEl.getBoundingClientRect();
    const bubWidth = bubbleEl.offsetWidth;
    if (!rowRect.width || !bubWidth) return;
    // Use untransformed layout center of the character button so hover/scale/rotation never skews the pointer.
    const charCenterX = (castRect.left - rowRect.left) + btn.offsetLeft + btn.offsetWidth * 0.5;
    const pad = 6;
    const maxX = Math.max(pad, rowRect.width - bubWidth - pad);
    const bx = Math.max(pad, Math.min(maxX, charCenterX - bubWidth * 0.5));
    const tx = Math.max(20, Math.min(bubWidth - 20, charCenterX - bx));
    bubbleEl.style.setProperty('--bx', bx.toFixed(1) + 'px');
    bubbleEl.style.setProperty('--tx', tx.toFixed(1) + 'px');
  }

  function swapCharImage(charIdx, key) {
    currentKeys[charIdx] = key;
    const btn = charBtns[charIdx];
    const im = btn?.querySelector('img');
    if (!im) return;
    const src = emoteSrc(key);
    if (im.getAttribute('src') !== src) im.src = src;
  }

  function triggerEmote(entry, {isUser = true, customText = '', chatter = null} = {}) {
    if (!entry) return;
    lastEmote = entry;
    const who = isUser ? {badge: 'sub', user: 'you', color: '#4ade80'} : chatter;
    pushChat({
      badge: who.badge,
      user: who.user,
      color: who.color,
      text: customText || entry.chat,
      key: entry.key
    });
    spawnFloaters(entry.key, isUser ? 3 : 1);

    if (isUser) {
      userPauseUntil = Date.now() + 5000;
      nudgeViews(1, 4);
      combo = lastUserKey === entry.key ? combo + 1 : 1;
      lastUserKey = entry.key;
      clearTimeout(comboTimer);
      comboTimer = setTimeout(() => {
        combo = 0;
        if (comboEl) comboEl.classList.remove('show');
        requestAnimationFrame(() => positionBubble(lastEmote.charIdx));
      }, 2200);
      if (comboEl) {
        comboEl.textContent = '×' + combo;
        comboEl.classList.toggle('show', combo >= 2);
      }
    } else if (comboEl && combo < 2) {
      comboEl.classList.remove('show');
    }

    swapCharImage(entry.charIdx, entry.key);
    if (bImgEl) bImgEl.src = emoteSrc(entry.key);
    if (bTxtEl) bTxtEl.textContent = entry.action;
    requestAnimationFrame(() => positionBubble(entry.charIdx));

    clearTimeout(reactTimer);
    charBtns.forEach((btn, i) => btn.classList.toggle('is-react', i === entry.charIdx));
    reactTimer = setTimeout(() => {
      charBtns.forEach(btn => btn.classList.remove('is-react'));
    }, 1250);
  }

  function pickRandomForChar(charIdx) {
    const pool = byChar[charIdx].filter(c => c.key !== currentKeys[charIdx]);
    return pool[Math.floor(Math.random() * pool.length)] || byChar[charIdx][0];
  }

  function pickRandomAny() {
    const pool = catalog.filter(c => c.key !== lastEmote.key);
    return pool[Math.floor(Math.random() * pool.length)] || catalog[0];
  }

  // Personalized, natural lines for every person in chat (minimum 4-8 tailored lines each, strict gender & vibe matching).
  const signatureLines = {
    'Tasnim': [
      {key: '1-5', text: 'Boba run after this?'},
      {key: '2-3', text: 'Did you even eat yet today?'},
      {key: '1-2', text: 'Rainy evening tea weather'},
      {key: '2-1', text: 'Still watching from the corner'},
      {key: '3-3', text: 'Save me an iced latte later'},
      {key: '1-4', text: 'Okay this stream is actually chill'}
    ],
    'Hiring Manager': [
      {key: '4-6', text: 'Drop the CV link please'},
      {key: '4-1', text: 'Free for a quick intro call?'},
      {key: '4-5', text: 'Just bookmarked this portfolio'},
      {key: '4-4', text: 'Check your inbox soon 👀'},
      {key: '4-3', text: 'Coffee chat sometime this week?'}
    ],
    'Cristiano Ronaldo': [
      {key: '4-2', text: 'Siuuuu!!'},
      {key: '4-5', text: 'Hala Madrid y nada más!'},
      {key: '4-3', text: 'Agua! Put the soda down'},
      {key: '4-6', text: 'Factos 👍👀'},
      {key: '4-1', text: 'Calma, calma, I am here'},
      {key: '4-4', text: 'In my mind I am always the best'},
      {key: '4-2', text: 'The king plays on Sunday'},
      {key: '4-5', text: '900+ goals and still counting'}
    ],
    'Bellingham': [
      {key: '4-5', text: 'Hala Madrid!'},
      {key: '4-2', text: 'Belligol, Belligol!'},
      {key: '4-1', text: 'Arms wide at the Bernabéu'},
      {key: '4-2', text: '90+5 winner, every single time'},
      {key: '4-4', text: 'Midfield locked down tonight'}
    ],
    'Mbappe': [
      {key: '4-2', text: 'Hala Madrid! Vamos!'},
      {key: '4-4', text: 'Nobody catching that counterattack'},
      {key: '4-5', text: 'Allez, onto the next round'},
      {key: '4-1', text: 'Crossed arms celebration ready'},
      {key: '4-6', text: 'Checking the offside line again'}
    ],
    'Murtaza Qizilbash': [
      {key: '4-4', text: 'Just wrapped a late vocal take'},
      {key: '4-3', text: 'Warm chai before soundcheck'},
      {key: '4-1', text: 'Unplugged acoustic night soon?'},
      {key: '4-6', text: 'Writing a new chorus right now'},
      {key: '4-5', text: 'Mic check sounded clean today'}
    ],
    'Kaavish': [
      {key: '4-3', text: 'Late night chai and Nindiya Re'},
      {key: '4-4', text: 'Tuning the acoustic for tonight'},
      {key: '4-6', text: 'Drafting melodies at 2 AM'},
      {key: '4-1', text: 'Bachpan hits different in rain'}
    ],
    'Anonto': [
      {key: '4-1', text: 'Bro what’s the dinner plan tonight?'},
      {key: '4-4', text: 'Hop on Discord in 10 mins'},
      {key: '4-2', text: 'One more ranked match then out'},
      {key: '4-3', text: 'Tong tea session after class?'},
      {key: '4-5', text: 'Don’t ghost the group chat bro'}
    ],
    'Kishor': [
      {key: '4-1', text: 'Bro when are we actually meeting?'},
      {key: '4-3', text: 'Save me a cup of cha'},
      {key: '4-4', text: 'Queue up, I’m already in lobby'},
      {key: '4-6', text: 'Still waiting on that playlist link'},
      {key: '4-5', text: 'Weekend hangout is overdue'}
    ],
    'Zarif': [
      {key: '4-1', text: 'Saint Martin trip part 2 when?'},
      {key: '4-3', text: 'Still miss those beach sunsets'},
      {key: '4-6', text: 'Count me in for the next road trip'},
      {key: '4-5', text: 'Old gang reunion is long overdue'}
    ],
    'Rohan': [
      {key: '4-5', text: 'That Saint Martin boat ride was wild'},
      {key: '4-1', text: 'Still remember that midnight beach walk'},
      {key: '4-3', text: 'Tea and adda this weekend?'},
      {key: '4-4', text: 'Tell Rabby I’m waiting on the Sylhet edit too'}
    ],
    'Rabby': [
      {key: '4-6', text: 'Where is the Sylhet tour video? Still not edited haha'},
      {key: '4-2', text: 'We need another Saint Martin trip soon'},
      {key: '4-3', text: 'Missing that Sylhet tea garden morning'},
      {key: '4-1', text: 'Drop the raw trip photos at least bro'},
      {key: '4-4', text: 'Bro promised the Sylhet vlog last year 😂'}
    ],
    'Tahmid': [
      {key: '4-2', text: 'Next family dawat treat is on you'},
      {key: '4-1', text: 'Bhai what game are we running tonight?'},
      {key: '4-3', text: 'Still owe me biryani from last month'},
      {key: '4-5', text: 'Cousin squad meetup this Friday?'}
    ],
    'Azleen': [
      {key: '4-1', text: 'Wait I literally just caught this live'},
      {key: '4-3', text: 'Bhai cold coffee break soon?'},
      {key: '4-4', text: 'Don’t skip dinner again tonight'},
      {key: '4-6', text: 'Tell Tahmid I’m bringing the controller'}
    ],
    'Taseen': [
      {key: '4-4', text: 'Late night Valorant queue tonight?'},
      {key: '4-1', text: 'Bro you’re actually awake early today'},
      {key: '4-3', text: 'Grabbing cha near Bashundhara later?'},
      {key: '4-5', text: 'That last round comeback was clutch'}
    ],
    'Sadid': [
      {key: '4-4', text: 'When’s the next FIFA rematch?'},
      {key: '4-3', text: 'Evening tong adda still on?'},
      {key: '4-6', text: 'Send me that editing preset later'},
      {key: '4-2', text: 'Clutching the last round as usual'}
    ],
    'Mahi': [
      {key: '1-5', text: 'Iced caramel coffee run soon?'},
      {key: '1-2', text: 'Late night chill playlist hits right'},
      {key: '2-3', text: 'Always here for the tea breaks'},
      {key: '3-2', text: 'Weekend hangout plans locked in?'}
    ]
  };
  const sigCursor = {};

  function nextSignature(name) {
    const list = signatureLines[name];
    if (!list) return null;
    const i = sigCursor[name] || 0;
    sigCursor[name] = (i + 1) % list.length;
    return list[i];
  }

  // Seed realistic initial Twitch chat rows immediately so chat feels alive on load.
  const initialFeed = [
    {chatter: chatters[0], entry: byKey['1-5'], text: 'Boba run after this?'},
    {chatter: chatters[1], entry: byKey['4-2'], text: 'Siuuuu!!'},
    {chatter: chatters[2], entry: byKey['4-6'], text: 'Drop the CV link please'},
    {chatter: chatters[7], entry: byKey['4-6'], text: 'Where is the Sylhet tour video? Still not edited haha'},
    {chatter: chatters[16], entry: byKey['4-5'], text: 'Hala Madrid!'}
  ];
  sigCursor['Tasnim'] = 1;
  sigCursor['Cristiano Ronaldo'] = 1;
  sigCursor['Hiring Manager'] = 1;
  sigCursor['Rabby'] = 1;
  sigCursor['Bellingham'] = 1;
  const seedCount = maxRows();
  initialFeed.slice(-seedCount).forEach(s => {
    pushChat({badge: s.chatter.badge, user: s.chatter.user, color: s.chatter.color, text: s.text, key: s.entry.key});
  });

  // Clicking any character randomizes their expression from their full pack.
  charBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => triggerEmote(pickRandomForChar(idx), {isUser: true}));
  });

  // Real chat input form submission.
  formEl?.addEventListener('submit', e => {
    e.preventDefault();
    const typed = inputEl ? inputEl.value.trim() : '';
    const entry = typed ? lastEmote : pickRandomAny();
    triggerEmote(entry, {isUser: true, customText: typed || entry.chat});
    if (inputEl) inputEl.value = '';
  });

  function pickRandomChatter() {
    let idx = Math.floor(Math.random() * chatters.length);
    if (idx === lastChatter) idx = (idx + 1) % chatters.length;
    lastChatter = idx;
    return chatters[idx];
  }

  let ambientStep = 0;

  // Gentle live randomization + realistic fluctuating viewer count while visible on /projects.
  function scheduleViewsTick() {
    clearTimeout(viewsTimer);
    viewsTimer = 0;
    const active = motionOk.matches && !document.hidden && !card.closest('[hidden]') && inView;
    if (!active) return;
    viewsTimer = setTimeout(() => {
      if (document.hidden || card.closest('[hidden]') || !inView) return;
      if (Math.random() < 0.34) viewerDrift *= -1;
      if (viewers < 1630) viewerDrift = 1;
      else if (viewers > 1885) viewerDrift = -1;
      const mag = 2 + Math.floor(Math.random() * 14);
      const jitter = Math.floor((Math.random() - 0.5) * 8);
      viewers = Math.max(1580, Math.min(1940, viewers + viewerDrift * mag + jitter));
      paintViews();
      scheduleViewsTick();
    }, 2200 + Math.floor(Math.random() * 1700));
  }

  function syncAmbient() {
    clearInterval(ambientTimer);
    ambientTimer = 0;
    clearTimeout(viewsTimer);
    viewsTimer = 0;
    const active = motionOk.matches && !document.hidden && !card.closest('[hidden]') && inView;
    if (!active) return;
    scheduleViewsTick();
    ambientTimer = setInterval(() => {
      if (document.hidden || card.closest('[hidden]') || !inView || Date.now() < userPauseUntil) return;
      ambientStep++;
      const chatter = pickRandomChatter();
      const sig = nextSignature(chatter.user);
      if (sig && byKey[sig.key]) {
        triggerEmote(byKey[sig.key], {isUser: false, chatter, customText: sig.text});
      } else {
        triggerEmote(pickRandomAny(), {isUser: false, chatter});
      }
      // Quietly refresh one idle character on the stage so all 4 packs stay lively without ever clobbering the speaker.
      if (ambientStep % 2 === 0) {
        const idleIdx = (ambientStep / 2) % 4;
        if (idleIdx !== lastEmote.charIdx) {
          swapCharImage(idleIdx, pickRandomForChar(idleIdx).key);
        }
      }
    }, 3100);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      inView = !!entries[0]?.isIntersecting;
      if (inView) requestAnimationFrame(() => positionBubble(lastEmote.charIdx));
      syncAmbient();
    }, {rootMargin: '120px 0px'}).observe(card);
  } else {
    inView = true;
  }

  if ('ResizeObserver' in window && bubbleEl.parentElement) {
    new ResizeObserver(() => positionBubble(lastEmote.charIdx)).observe(bubbleEl.parentElement);
  }
  window.addEventListener('resize', () => positionBubble(lastEmote.charIdx), {passive: true});
  window.addEventListener('portfolio:navigate', () => {
    requestAnimationFrame(() => positionBubble(lastEmote.charIdx));
    syncAmbient();
  });
  document.addEventListener('visibilitychange', syncAmbient);
  motionOk.addEventListener('change', syncAmbient);
  document.fonts?.ready?.then(() => positionBubble(lastEmote.charIdx));
  requestAnimationFrame(() => positionBubble(lastEmote.charIdx));
  syncAmbient();
})();
