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
    return {image, button, description, src:'IMG/web/rydeksa/' + file + '.webp'};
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
  const device = find('.veggie-preview');
  const picker = find('.veggie-picker');
  const track = find('.veggie-track');
  const screens = [...track.children].map((image, index) => {
    image.draggable = false;
    return {image, button:picker.children[index], src:image.src};
  });
  initTour({project, device, picker, track, screens, update(screen, index) {
    picker.style.setProperty('--step', index);
  }});
})();

// Both tours share one gesture model. The phone and the browser are
// independent, including during a fast swipe or a change of page.
function initTour({project, device, picker, track, screens, update}) {
  screens.forEach(({button}, index) => button.onclick = () => select(index));
  const last = screens.length - 1;
  let active = -1;
  let target = 0;
  let drag = null;
  let suppressClick = false;
  let motion = null;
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
  const clamp = n => Math.max(0, Math.min(last, n));
  function position() {
    const matrix = getComputedStyle(track).transform;
    return matrix === 'none' || !width ? 0 : clamp(-new DOMMatrixReadOnly(matrix).m41 / width);
  }
  function stop() {
    motion?.cancel();
    motion = null;
  }
  function settle(from, speed = 0) {
    stop();
    track.style.transform = transform(target);
    const delta = target - from;
    if (!scrollLinkedHeader.matches || !track.animate || Math.abs(delta) < .001) {
      describe(target);
      return;
    }
    // A direct feature choice skips unrelated intermediate screenshots.
    if (Math.abs(delta) > 1.05) {
      describe(target);
      motion = track.animate([{opacity:.78}, {opacity:1}], {duration:165, easing:'ease-out'});
    } else {
      const flick = Math.max(0, Math.sign(delta) * speed);
      const duration = 235 + 155 * Math.sqrt(Math.abs(delta)) - Math.min(85, flick * 85);
      motion = track.animate([{transform:transform(from)}, {transform:transform(target)}],
        {duration, easing:'cubic-bezier(.2,.78,.2,1)'});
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
    describe(target);
  }
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width !== width) reset();
  }).observe(track);
  window.addEventListener('portfolio:navigate', reset);
  scrollLinkedHeader.addEventListener('change', reset);
  reset();
}

// Keep one inline player for the two channels. No YouTube requests until play.
(() => {
  const stage = find('.film-still');
  const poster = find('.film-poster');
  const close = find('.film-close');
  const link = find('.film-credit a');
  const title = link.querySelector('span');
  const caption = find('.screening p');
  const description = caption.textContent;
  const tracks = all('.playlist .track');
  let player;
  let current;

  function identify(track) {
    current?.removeAttribute('aria-current');
    current = track;
    track.setAttribute('aria-current', 'true');
    title.textContent = track.querySelector('span').textContent;
    link.href = 'https://www.youtube.com/watch?v=' + track.dataset.video;
    caption.textContent = track === tracks[0] ? description : track.closest('.channel').querySelector('h3').textContent.trim();
  }
  function stop() {
    player?.remove();
    player = null;
    close.hidden = true;
    poster.removeAttribute('aria-busy');
    poster.removeAttribute('aria-hidden');
    poster.classList.remove('switching');
    poster.tabIndex = 0;
    identify(tracks[0]);
  }
  function play(track) {
    if (localFile) {
      window.open('https://www.youtube.com/watch?v=' + track.dataset.video, '_blank', 'noopener,noreferrer');
      return;
    }
    const bounds = stage.getBoundingClientRect();
    if (bounds.top < 84 || bounds.bottom > innerHeight) {
      stage.scrollIntoView({block:'start', behavior:scrollLinkedHeader.matches ? 'smooth' : 'instant'});
    }
    if (player && current === track) {
      player.focus({preventScroll:true});
      return;
    }
    player?.remove();
    poster.classList.toggle('switching', track !== tracks[0]);
    identify(track);
    const frame = document.createElement('iframe');
    frame.title = title.textContent + ' on YouTube';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = 'https://www.youtube-nocookie.com/embed/' + track.dataset.video + '?playsinline=1&rel=0&autoplay=1';
    frame.onload = () => {
      if (frame !== player) return;
      frame.classList.add('ready');
      poster.removeAttribute('aria-busy');
      if (document.activeElement === poster || document.activeElement === track) frame.focus({preventScroll:true});
      poster.setAttribute('aria-hidden', 'true');
      poster.tabIndex = -1;
    };
    player = frame;
    poster.setAttribute('aria-busy', 'true');
    poster.tabIndex = -1;
    close.hidden = false;
    stage.append(frame);
  }
  poster.onclick = () => play(tracks[0]);
  tracks.forEach(track => track.onclick = () => play(track));
  close.onclick = () => {
    stop();
    poster.focus({preventScroll:true});
  };
  window.addEventListener('portfolio:navigate', stop);
  window.addEventListener('pagehide', stop);
  stop();
})();
