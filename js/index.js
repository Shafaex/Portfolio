'use strict';

const find = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const themeButtons = all('.theme');
const header = find('.header');
const dialog = find('.image-viewer');
const mobile = matchMedia('(max-width: 600px)');

function paintTheme() {
  const dark = root.dataset.theme === 'dark';
  for (const button of themeButtons) {
    button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }
  find('meta[name="theme-color"]').content = dark ? '#000000' : '#ffffff';
}
function switchTheme() {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  paintTheme();
  // Commit palette changes before this frame paints, while letting the MacBook,
  // iPhone, and Homepage 3-World Stack smoothly crossfade their wallpapers and icons.
  for (const animation of document.getAnimations()) {
    if (animation.effect?.target?.closest?.('.mba-screen, .ios-screen, .deck-card')) continue;
    if (/color|shadow|fill|stroke/.test(animation.transitionProperty)) animation.finish();
  }
  try { localStorage.setItem('shafaex-theme', root.dataset.theme); } catch {}
}
for (const button of themeButtons) button.addEventListener('click', switchTheme);
paintTheme();

const pageMeta = JSON.parse(find('#page-meta').textContent);
const siteOrigin = new URL(find('link[rel="canonical"]').href).origin;
function updatePageMeta(route) {
  const meta = pageMeta[route];
  const url = siteOrigin + paths[route];
  document.title = meta.title;
  find('link[rel="canonical"]').href = url;
  find('meta[name="description"]').content = meta.description;
  find('meta[property="og:title"]').content = meta.title;
  find('meta[property="og:description"]').content = meta.description;
  find('meta[property="og:url"]').content = url;
  find('meta[property="og:image"]').content = siteOrigin + '/assets/img/' + (meta.image || 'brand/about.webp');
  find('meta[property="og:image:alt"]').content = meta.alt || 'Shafayat Uddin';
}

const homePage = find('#view-home');
const portrait = find('.home-link');
const scrollLinkedHeader = matchMedia('(prefers-reduced-motion: no-preference)');
let lastScroll = 0;
let headerLift = 0;
let portraitTravel;
let turnPoint;
let headerFrame;

function updateHeader() {
  headerFrame = 0;
  // Ignore elastic overscroll at either end of the page.
  const y = Math.max(0, Math.min(scrollY, root.scrollHeight - root.clientHeight));
  if (mobile.matches) {
    mobileDock.follow(y, y - lastScroll);
    lastScroll = y;
    return;
  }
  const keepVisible = scrollLinkedHeader.matches
    ? (homePage.hidden ? 0 : Math.max(116, portraitTravel))
    : Math.max(64, portraitTravel);
  const pinned = y <= keepVisible ||  header.querySelector(':focus-visible');
  const remaining = portraitTravel ? Math.max(0, 1 - y / portraitTravel) : 0;
  if (y !== lastScroll && header.classList.contains('routing')) header.classList.remove('routing');
  if (remaining || !portrait.classList.contains('compact')) {
    portrait.style.setProperty('--remaining', remaining);
    portrait.classList.toggle('compact', remaining === 0);
  }

  // Travel with the page and stop at the exact scroll position.
  // Count only movement past the home portrait's docking area.
  if (scrollLinkedHeader.matches) {
    const delta = y - Math.max(lastScroll, keepVisible);
    lastScroll = y;
    const lift = pinned ? 0 : Math.max(0, Math.min(128, headerLift + delta));
    if (lift !== headerLift) {
      headerLift = lift;
      header.style.setProperty('--header-offset', -lift + 'px');
    }
    return;
  }

  // With reduced motion, switch visibility after a small scroll threshold.
  if (pinned) {
    header.classList.remove('is-away');
    turnPoint = Math.max(y, keepVisible);
    return;
  }
  const away = header.classList.contains('is-away');
  turnPoint = away ? Math.max(turnPoint, y) : Math.min(turnPoint, y);
  if (away ? turnPoint - y >= 8 : y - turnPoint >= 20) {
    header.classList.toggle('is-away', !away);
    turnPoint = y;
  }
}

function resetHeader() {
  portraitTravel = homePage.hidden ? 0 : parseFloat(getComputedStyle(header).getPropertyValue('--portrait-travel'));
  lastScroll = scrollY;
  headerLift = 0;
  header.style.removeProperty('--header-offset');
  turnPoint = scrollY;
  header.classList.remove('is-away');
  mobileDock.reset();
  // A queued scroll from the old page must never paint over the new route.
  cancelAnimationFrame(headerFrame);
  updateHeader();
}
header.addEventListener('focusin', event => {
  if (!scrollLinkedHeader.matches || event.target.matches(':focus-visible')) resetHeader();
});
scrollLinkedHeader.addEventListener('change', resetHeader);
matchMedia('(max-width: 800px)').addEventListener('change', resetHeader);
window.addEventListener('resize', () => header.classList.remove('routing'));
window.addEventListener('pageshow', event => {
  // navigate() already set up the dock. A slow image can finish loading
  // after the user has started scrolling, so preserve that interaction.
  if (!mobile.matches || event.persisted) resetHeader();
});
window.addEventListener('scroll', () => {
  if (!headerFrame) headerFrame = requestAnimationFrame(updateHeader);
}, {passive:true});

const paths = {
  home: '/', about: '/about', timeline: '/timeline', projects: '/projects',
  contact: '/contact', brochure: '/brochure', emotes: '/emotes'
};
const routes = new Map(Object.entries(paths).map(([name, path]) => [path, name]));
routes.set('/connect', 'contact');
const localFile = location.protocol === 'file:';
const localPath = name => name === 'home' ? 'index.html' : 'index.html?page=' + name;

// Warm just the first image on intentional navigation, reusing the browser image cache.
const routeCovers = {
  home: 'home/1-preview.webp', about: 'brand/about.webp', projects: 'rydeksa/map.webp',
  emotes: 'emotes/1-1.webp', brochure: 'brochure/project-brochure-3.jpg', contact: 'brand/contact-qr.png'
};
const warmed = new Set();
function warmCover(event) {
  if (localFile || navigator.connection?.saveData || navigator.connection?.effectiveType?.includes('2g')) return;
  const link = event.target.closest('a[href]');
  if (!link || link.origin !== location.origin || link.pathname === location.pathname) return;
  const cover = routeCovers[routes.get(link.pathname)];
  if (!cover || warmed.has(cover)) return;
  warmed.add(cover);
  const image = new Image();
  image.fetchPriority = 'low';
  image.src = 'assets/img/' + cover;
}
for (const type of ['pointerover', 'focusin', 'pointerdown']) {
  document.addEventListener(type, warmCover, {passive: true});
}

// Keep the still image behind each preview until the browser can play it.
// A slow network or an autoplay restriction should leave the poster intact.
function createPreview(video) {
  if (!video) return () => {};
  const card = video.parentElement;
  let active = false;
  const showPoster = () => card.classList.remove('is-video-live');
  video.addEventListener('playing', () => {
    if (active && !video.paused) card.classList.add('is-video-live');
  });
  video.addEventListener('error', showPoster);
  video.addEventListener('emptied', showPoster);
  video.addEventListener('waiting', showPoster);

  return enabled => {
    active = enabled;
    if (!active) {
      video.pause();
      showPoster();
      return;
    }
    if (!video.paused && !video.error) return;
    if (!video.src || video.error) video.src = video.dataset.src;
    video.muted = true;
    video.play()?.catch(() => {
      if (video.paused) showPoster();
    });
  };
}

// Homepage 3-World Stack: GPU-composited scroll reveal + minimal deck stepper + living card deck.
(() => {
  const homeView = find('#view-home');
  const stackSection = find('#home-stack');
  const ruleEl = find('#stack-rule');
  const deckStage = find('#deck-stage');
  const deck = find('#home-deck');
  const prevBtn = find('#deck-prev');
  const nextBtn = find('#deck-next');
  const countEl = find('#deck-count');
  if (!homeView || !stackSection || !deck) return;

  const cards = [...deck.querySelectorAll('.deck-card')];
  const pips = [...stackSection.querySelectorAll('.deck-pip')];
  const controlsEl = stackSection.querySelector('.deck-controls');
  const mask1 = stackSection.querySelector('[data-mask="1"]');
  const leadEl = stackSection.querySelector('.stack-lead');
  const videoCard = cards[0];
  const setPreview = createPreview(videoCard?.querySelector('.deck-video'));
  const motionOk = matchMedia('(prefers-reduced-motion: no-preference)');
  const mobileMq = matchMedia('(max-width: 760px)');

  let topIdx = 0;
  let inView = false;
  let nearView = false;
  let scrollBound = false;
  let currentP = 1;
  let targetP = 1;
  let rafId = 0;
  let flipping = false;
  let flipTimer = 0;
  let cachedVh = window.innerHeight || 800;
  let cachedMaxScroll = 0;

  const clamp01 = v => Math.max(0, Math.min(1, v));
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
  const easeOutQuint = t => 1 - Math.pow(1 - t, 5);

  function refreshMetrics() {
    cachedVh = window.innerHeight || 800;
    cachedMaxScroll = Math.max(0, document.documentElement.scrollHeight - cachedVh);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { syncDeckVideo(); }
    else {
      setPreview(false);
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }
  });

  function syncDeckVideo() {
    const live = motionOk.matches && !document.hidden && !homeView.hidden && inView;
    if (deckStage) deckStage.classList.toggle('is-live', live);
    setPreview(live && topIdx === 0);
  }

  function computeTarget() {
    if (!motionOk.matches) return 1;
    if (homeView.hidden) return currentP;
    if (cachedMaxScroll > 0 && window.scrollY >= cachedMaxScroll - 24) return 1;
    const top = stackSection.getBoundingClientRect().top;
    const startY = cachedVh * 0.96;
    const endY = cachedVh * (mobileMq.matches ? 0.44 : 0.34);
    return clamp01((startY - top) / Math.max(1, startY - endY));
  }

  function clearInlineReveals() {
    stackSection.classList.remove('is-scrubbing');
    if (ruleEl) { ruleEl.style.transform = ''; ruleEl.style.opacity = ''; }
    if (mask1) { mask1.style.opacity = ''; mask1.style.transform = ''; }
    if (leadEl) { leadEl.style.opacity = ''; leadEl.style.transform = ''; }
    if (controlsEl) { controlsEl.style.opacity = ''; controlsEl.style.transform = ''; }
    if (deckStage) { deckStage.style.opacity = ''; deckStage.style.transform = ''; }
    cards.forEach(c => { c.style.transform = ''; c.style.opacity = ''; });
  }

  function renderProgress(p) {
    if (!motionOk.matches || p >= 0.995) {
      clearInlineReveals();
      return;
    }

    const mobile = mobileMq.matches;
    const ruleP = easeOutQuint(clamp01(p / 0.62));
    if (ruleEl) {
      ruleEl.style.transform = `scaleX(${ruleP.toFixed(4)})`;
      ruleEl.style.opacity = (0.15 + 0.85 * ruleP).toFixed(3);
    }

    const l1 = easeOutQuint(clamp01((p - 0.10) / 0.48));
    const leadIn = easeOutCubic(clamp01((p - 0.20) / 0.46));
    const ctrlIn = easeOutCubic(clamp01((p - 0.28) / 0.46));

    if (mask1) {
      mask1.style.transform = `translate3d(0, ${((1 - l1) * 104).toFixed(1)}%, 0)`;
      mask1.style.opacity = (0.12 + 0.88 * l1).toFixed(3);
    }
    if (leadEl) {
      leadEl.style.transform = `translate3d(0, ${((1 - leadIn) * 14).toFixed(1)}px, 0)`;
      leadEl.style.opacity = (0.1 + 0.9 * leadIn).toFixed(3);
    }
    if (controlsEl) {
      controlsEl.style.transform = `translate3d(0, ${((1 - ctrlIn) * 12).toFixed(1)}px, 0)`;
      controlsEl.style.opacity = (0.1 + 0.9 * ctrlIn).toFixed(3);
    }

    const deckIn = easeOutQuint(clamp01((p - 0.16) / 0.64));
    if (deckStage) {
      deckStage.style.opacity = (0.2 + 0.8 * deckIn).toFixed(3);
      deckStage.style.transform = `translate3d(0, ${((1 - deckIn) * 24).toFixed(1)}px, 0) scale(${(0.96 + 0.04 * deckIn).toFixed(4)})`;
    }

    if (!flipping) {
      stackSection.classList.add('is-scrubbing');
      const p1x = mobile ? 10 : 14;
      const p1y = mobile ? 10 : 13;
      const p2x = mobile ? 18 : 26;
      const p2y = mobile ? 19 : 25;
      const s1 = mobile ? 0.96 : 0.955;
      const s2 = mobile ? 0.92 : 0.91;
      const r1 = mobile ? 1 : 1.3;
      const r2 = mobile ? 2 : 2.5;

      cards.forEach(c => {
        const pos = Number(c.dataset.pos);
        if (pos === 0) {
          c.style.transform = 'translate3d(0, 0, 0) scale(1) rotate(0deg)';
        } else if (pos === 1) {
          const s = 0.985 - (0.985 - s1) * deckIn;
          c.style.transform = `translate3d(${(p1x * deckIn).toFixed(2)}px, ${(p1y * deckIn).toFixed(2)}px, 0) scale(${s.toFixed(4)}) rotate(${(r1 * deckIn).toFixed(2)}deg)`;
        } else {
          const s = 0.97 - (0.97 - s2) * deckIn;
          c.style.transform = `translate3d(${(p2x * deckIn).toFixed(2)}px, ${(p2y * deckIn).toFixed(2)}px, 0) scale(${s.toFixed(4)}) rotate(${(r2 * deckIn).toFixed(2)}deg)`;
        }
      });
    }
  }

  function tickScroll() {
    rafId = 0;
    if (homeView.hidden || document.hidden || !nearView) return;
    targetP = computeTarget();
    const diff = targetP - currentP;
    if (Math.abs(diff) < 0.0012) {
      currentP = targetP;
      renderProgress(currentP);
      return;
    }
    currentP += diff * 0.16;
    renderProgress(currentP);
    rafId = requestAnimationFrame(tickScroll);
  }

  function wakeScroll(snap = false) {
    if (homeView.hidden) return;
    targetP = computeTarget();
    if (snap || !motionOk.matches) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      currentP = targetP;
      renderProgress(currentP);
      return;
    }
    if (!rafId) rafId = requestAnimationFrame(tickScroll);
  }

  function onScroll() { wakeScroll(false); }

  function bindScroll(active) {
    const shouldBind = active && !homeView.hidden && motionOk.matches;
    if (shouldBind === scrollBound) return;
    scrollBound = shouldBind;
    if (shouldBind) {
      refreshMetrics();
      window.addEventListener('scroll', onScroll, { passive: true });
      wakeScroll(false);
    } else {
      window.removeEventListener('scroll', onScroll);
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }
  }

  function setDeck(next) {
    topIdx = ((next % cards.length) + cards.length) % cards.length;
    flipping = true;
    clearTimeout(flipTimer);
    stackSection.classList.remove('is-scrubbing');
    cards.forEach((c, i) => {
      c.style.transform = '';
      c.style.opacity = '';
      c.dataset.pos = String((i - topIdx + cards.length) % cards.length);
    });
    pips.forEach((p, i) => {
      const on = i === topIdx;
      p.classList.toggle('is-on', on);
      p.setAttribute('aria-selected', String(on));
    });
    if (countEl) countEl.textContent = `0${topIdx + 1} / 0${cards.length}`;
    if (deckStage) deckStage.dataset.active = String(topIdx);
    syncDeckVideo();
    flipTimer = setTimeout(() => { flipping = false; }, 480);
  }

  deck.addEventListener('click', e => {
    if (e.target.closest('a.deck-go')) return;
    setDeck(topIdx + 1);
  });
  deck.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); setDeck(topIdx + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); setDeck(topIdx - 1); }
  });
  prevBtn?.addEventListener('click', () => setDeck(topIdx - 1));
  nextBtn?.addEventListener('click', () => setDeck(topIdx + 1));
  pips.forEach(p => p.addEventListener('click', () => setDeck(Number(p.dataset.deck))));

  let swipe = null;
  deck.addEventListener('touchstart', e => {
    if (e.touches.length === 1) swipe = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  deck.addEventListener('touchend', e => {
    if (!swipe) return;
    const dx = e.changedTouches[0].clientX - swipe.x;
    const dy = e.changedTouches[0].clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) > Math.max(42, Math.abs(dy))) setDeck(topIdx + (dx < 0 ? 1 : -1));
  }, { passive: true });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.15;
      syncDeckVideo();
    }, { threshold: 0.15 }).observe(deck);

    new IntersectionObserver(([entry]) => {
      nearView = entry.isIntersecting;
      bindScroll(nearView);
    }, { rootMargin: '260px 0px 260px 0px' }).observe(stackSection);
  } else {
    inView = true;
    nearView = true;
    syncDeckVideo();
    bindScroll(true);
  }

  window.addEventListener('resize', () => {
    refreshMetrics();
    if (nearView) wakeScroll(true);
  }, { passive: true });
  mobileMq.addEventListener?.('change', () => {
    refreshMetrics();
    if (nearView) wakeScroll(true);
  });
  motionOk.addEventListener?.('change', () => {
    syncDeckVideo();
    bindScroll(nearView);
    wakeScroll(true);
  });
  window.addEventListener('portfolio:navigate', () => {
    syncDeckVideo();
    if (homeView.hidden) {
      bindScroll(false);
    } else {
      requestAnimationFrame(() => {
        refreshMetrics();
        bindScroll(nearView);
        wakeScroll(true);
      });
    }
  });

  requestAnimationFrame(() => {
    refreshMetrics();
    wakeScroll(true);
  });
})();

// A file opened directly in Finder has no server to resolve the public paths.
if (localFile) {
  for (const link of all('a[href^="/"]')) {
    const path = link.getAttribute('href');
    if (routes.has(path)) link.href = localPath(routes.get(path));
  }
}

// Keep the dock outside the animated page so its glass and selection stay live.
const mobileDock = (() => {
  const dock = find('.dock');
  const dockTheme = find('.dock-theme');
  const wrap = dock.parentElement;
  const row = find('.dock-row');
  const links = all('.dock a');
  const baseLabels = links.map(link => link.getAttribute('aria-label') || '');
  const mail = find('#ct-mail-stage');
  const contact = find('#view-contact');
  let travel = 0;
  let protecting = false;
  // Avoid covering Send or New message on phones where the form ends behind the dock.
  function protectMail() {
    if (!mobile.matches || contact.hidden) return false;
    const bounds = dock.getBoundingClientRect();
    const footer = mail.querySelector(mail.classList.contains('is-sent')
      ? '.ct-mail-done .ct-mw-foot' : '#composer .ct-mw-foot').getBoundingClientRect();
    return footer.bottom >= bounds.top - 8 && footer.top <= bounds.bottom + 8;
  }
  function updateProtection() {
    const overlap = protectMail();
    if (overlap !== protecting) {
      protecting = overlap;
      mail.classList.toggle('dock-overlap', overlap);
      if (overlap && !gesture && !wrap.querySelector(':focus-visible')) fold(true);
    }
  }
  new ResizeObserver(updateProtection).observe(mail);
  // Safari resizes its viewport as its toolbars move. A new scroll limit
  // isn't a reversal, even if the browser adjusts the offset at the bottom.
  let lastWidth = innerWidth;
  window.addEventListener('resize', () => {
    if (mobile.matches && (innerWidth !== lastWidth || scrollY + innerHeight >= root.scrollHeight - 1)) {
      travel = 0;
      lastScroll = Math.max(0, Math.min(scrollY, root.scrollHeight - root.clientHeight));
    }
    lastWidth = innerWidth;
    updateProtection();
  });
  mail.addEventListener('focusin', event => {
    if (mobile.matches && event.target.matches('input, textarea')) fold(true);
  });
  let gesture;
  let hold;
  let suppressClick = false;

  const compact = () => dock.classList.contains('compact');
  const spot = link => {
    const idx = links.indexOf(link);
    if (idx >= 0) dock.style.setProperty('--spot', idx);
  };
  const current = () => dock.querySelector('[aria-current]');

  function fold(value) {
    travel = 0;
    if (compact() === value) return;
    dock.classList.toggle('compact', value);
    if (dockTheme) dockTheme.inert = value;
    links.forEach((link, i) => {
      const active = link.hasAttribute('aria-current');
      link.inert = value && !active;
      link.setAttribute('aria-label', baseLabels[i] + (value && active ? ', expand navigation' : ''));
    });
  }

  function follow(y, delta) {
    updateProtection();
    if (gesture || wrap.querySelector(':focus-visible') || (protecting && compact())) {
      travel = 0;
      return;
    }
    // Measure net travel from the last turning point. Tiny counter-movements
    // during inertia should neither reset a swipe nor toggle the dock.
    if (y <= 10) return fold(false);
    if (!delta) return;
    if (compact()) {
      travel = Math.min(0, travel + delta);
      if (travel <= -24) fold(false);
    } else {
      travel = Math.max(0, travel + delta);
      if (y >= 60 && travel >= 42) fold(true);
    }
  }

  find('.footer-top')?.addEventListener('click', () => {
    window.scrollTo({top: 0, behavior: scrollLinkedHeader.matches ? 'smooth' : 'instant'});
  });

  links.forEach((link, i) => {
    link.style.setProperty('--i', i);
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) fold(false);
    });
  });
  document.addEventListener('keydown', event => {
    if (mobile.matches && event.key === 'Tab') fold(false);
    if (event.key === 'Escape' && gesture) release();
  });

  // Ordinary taps and keyboard activation use the same links as the site router.
  dock.addEventListener('click', event => {
    if (suppressClick && event.detail) {
      suppressClick = false;
      event.preventDefault();
      return;
    }
    if (compact()) {
      event.preventDefault();
      if (protecting) {
        // Clear only the space the expanded dock needs. Ignore our own scroll event.
        const distance = mail.getBoundingClientRect().bottom - dock.getBoundingClientRect().top + 12;
        window.scrollBy({top: distance, behavior: 'instant'});
        lastScroll = scrollY;
        updateProtection();
      }
      fold(false);
      return;
    }
    const link = event.target.closest('a');
    if (!link || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    spot(link);
    if (link.href === location.href && !leaving) {
      event.preventDefault();
      window.scrollTo({top: 0, behavior: scrollLinkedHeader.matches ? 'smooth' : 'instant'});
    }
  });

  function hit(x) {
    const {left, width} = gesture.bounds;
    const index = Math.floor((x - left) / width * links.length);
    return links[Math.max(0, Math.min(links.length - 1, index))];
  }

  function peek(x) {
    const link = hit(x);
    if (gesture.preview === link) return;
    gesture.preview = link;
    dock.classList.add('scrub');
    for (const item of links) item.classList.toggle('peek', item === link);
    spot(link);
  }

  function release() {
    clearTimeout(hold);
    gesture = null;
    dock.classList.remove('scrub');
    for (const link of links) link.classList.remove('peek');
    spot(current());
  }

  dock.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    if (compact()) return;
    gesture = {id: event.pointerId, x: event.clientX, y: event.clientY, bounds: row.getBoundingClientRect()};
    event.target.setPointerCapture(event.pointerId);
    hold = setTimeout(() => peek(gesture.x), 235);
  });
  dock.addEventListener('pointermove', event => {
    if (event.pointerId !== gesture?.id) return;
    const dx = Math.abs(event.clientX - gesture.x);
    const dy = Math.abs(event.clientY - gesture.y);
    if (dy > 8 && dy > dx && !gesture.preview) {
      suppressClick = true;
      release();
      return;
    }
    if (gesture.preview || (dx > 5 && dx > dy)) {
      clearTimeout(hold);
      peek(event.clientX);
    }
  });
  dock.addEventListener('pointerup', event => {
    if (event.pointerId !== gesture?.id) return;
    const {clientX: x, clientY: y} = event;
    const r = gesture.bounds;
    const cancel = x < r.left - 17 || x > r.right + 17 || y < r.top - 43 || y > r.bottom + 37;
    // A drag ends over a different link. Ignore the browser click on the starting icon.
    const target = gesture.preview || !event.target.closest('a') ? hit(x) : null;
    suppressClick = cancel || !!target;
    release();
    if (!cancel && target) target.click();
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    dock.addEventListener(type, event => {
      if (event.pointerId === gesture?.id) release();
    });
  }
  dock.addEventListener('contextmenu', event => event.preventDefault());

  return {follow, reset() {
    protecting = protectMail();
    mail.classList.toggle('dock-overlap', protecting);
    fold(protecting);
    release();
  }};
})();
mobile.addEventListener('change', resetHeader);

// Store a separate offset for each visit, including repeated visits to the same URL.
let entry = history.state?.entry ?? 0;
const positions = new Map();
function navigate() {
  const legacy = location.hash.slice(1);
  const current = localFile ? new URLSearchParams(location.search).get('page') : routes.get(location.pathname);
  const previous = legacy === 'connect' ? 'contact' : legacy;
  const page = current === 'connect' ? 'contact' : current;
  const route = Object.hasOwn(paths, previous) ? previous : (Object.hasOwn(paths, page) ? page : 'home');
  if (localFile && legacy) return location.replace(localPath(route));
  if (!localFile && (location.hash || location.pathname !== paths[route])) {
    history.replaceState(null, '', paths[route] + location.search);
  }
  const active = ['brochure', 'emotes'].includes(route) ? 'projects' : route;
  if (dialog.open) dialog.close();
  if (route === 'projects') {
    // Show the logo, download badge and first phone screen before loading the other slides.
    for (const image of all('#rydeksa .project-heading img, .ryde-track img:first-child')) {
      image.fetchPriority = 'high';
      image.loading = 'eager';
    }
  }
  all('.page').forEach(page => { page.hidden = page.id !== 'view-' + route; });
  all('header nav a, .dock a').forEach(link => {
    if (link.getAttribute('href') === (localFile ? localPath(active) : paths[active])) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  updatePageMeta(route);
  const featured = route === 'projects' ? document.getElementById(history.state?.project) : null;
  const savedY = positions.get(entry) ?? history.state?.scrollY;
  if (savedY != null) {
    window.scrollTo({top: savedY, behavior: 'instant'});
  } else if (featured) {
    const fits = featured.offsetHeight + 84 <= innerHeight;
    featured.scrollIntoView({block: fits ? 'center' : 'start', behavior: 'instant'});
  } else window.scrollTo(0, 0);
  resetHeader();
  window.dispatchEvent(new Event('portfolio:navigate'));
  return featured?.querySelector('.yt-play-btn') || featured || find('main');
}

// Keep the sticky controls live. Capturing the header also captured the
// expanded portrait at its old position while the compact one appeared.
history.scrollRestoration = 'manual';
const pageSurfaces = [find('main'), find('footer')];
let pageMotion = [];
let leaving = false;

function showPage() {
  leaving = false;
  pageMotion.forEach(animation => animation.cancel());
  pageMotion = [];
  const animate = scrollLinkedHeader.matches && !!header.animate;
  header.classList.toggle('routing', animate);
  navigate()?.focus({preventScroll:true});
  if (!animate) return;
  pageMotion = pageSurfaces.map(element => element.animate([
    {opacity: .12, transform: 'translateY(5px)'},
    {opacity: 1, transform: 'none'}
  ], {duration: 240, easing: 'cubic-bezier(.22,.76,.26,1)'}));
}

function changePage() {
  if (!scrollLinkedHeader.matches || !header.animate || document.hidden) return showPage();
  // A burst of clicks shares one exit. Read the latest URL at the swap.
  if (leaving) return;
  leaving = true;
  const opacity = getComputedStyle(pageSurfaces[0]).opacity;
  const transform = getComputedStyle(pageSurfaces[0]).transform;
  pageMotion.forEach(animation => animation.cancel());
  pageMotion = pageSurfaces.map(element => element.animate([
    {opacity, transform}, {opacity: .08, transform: 'translateY(-3px)'}
  ], {duration: 80, easing: 'ease-in', fill: 'forwards'}));
  const exit = pageMotion[0];
  exit.onfinish = () => { if (exit === pageMotion[0]) showPage(); };
}
scrollLinkedHeader.addEventListener('change', () => {
  if (leaving) showPage();
  else pageMotion.forEach(animation => animation.cancel());
});
window.addEventListener('popstate', event => {
  if (!leaving) positions.set(entry, scrollY);
  entry = event.state?.entry ?? 0;
  changePage();
});
window.addEventListener('hashchange', () => {
  if (location.hash) changePage();
});
find('.skip').addEventListener('click', event => {
  event.preventDefault();
  find('main').focus();
});
document.addEventListener('click', event => {
  if (localFile || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href]:not([target]):not([download])');
  if (!link || link.origin !== location.origin || !routes.has(link.pathname)) return;
  event.preventDefault();
  if (link.matches('.back') && history.state?.fromProjects) {
    history.back();
    return;
  }
  if (link.href !== location.href) {
    if (!leaving) {
      positions.set(entry, scrollY);
      history.replaceState({...history.state, entry, scrollY}, '');
    }
    const fromProjects = location.pathname === paths.projects;
    entry++;
    positions.delete(entry);
    history.pushState({entry, fromProjects, project: link.dataset.project}, '', link.href);
  } else {
    if (!scrollY && !history.state?.project) return;
    positions.delete(entry);
    history.replaceState({entry}, '');
  }
  changePage();
});

// Keep the purchase date separate from the date this photograph was taken.
function macBookAge(now = new Date()) {
  const months = (now.getFullYear() - 2023) * 12 + now.getMonth() - 8 - (now.getDate() < 14 ? 1 : 0);
  if (months < 12) return 'less than a year ago';
  const years = Math.floor(months / 12);
  const extra = months % 12;
  const count = years + (extra >= 9 ? 1 : 0);
  const amount = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][count] || count;
  const qualifier = extra >= 9 ? 'almost ' : extra >= 4 ? 'over ' : extra ? 'just over ' : '';
  return qualifier + amount + (count === 1 ? ' year ago' : ' years ago');
}

const gallery = [
  {
    date: 'Sep 4, 2025',
    title: 'Goodbye, Windows',
    mobileNote: 'I got this MacBook ' + macBookAge() + '. I haven’t missed Windows since.',
    note: 'I bought this MacBook with my own money ' + macBookAge() + '. Still one of my favorite decisions.',
    alt: 'A closed laptop with a colorful cover in a patch of sunlight',
    swatches: ['#e8604c', '#f38b6b', '#9ad0e6', '#16468b']
  },
  {
    date: 'Aug 19, 2026',
    title: 'On the way home',
    mobileNote: 'I was on the bus home from NSU when the sky turned this shade of orange.',
    note: 'Caught this sunset through a moving bus window on my way back from NSU.',
    alt: 'An orange sunset above silhouetted treetops',
    position: '50% 68%',
    swatches: ['#ff6a2b', '#ff9a52', '#9f6c78', '#1d1a1a']
  },
  {
    date: 'Jun 27, 2024',
    title: 'Always looking up',
    mobileNote: 'I always think I’ve taken enough photos of planes. Then another one flies over.',
    note: 'I have a thing for photographing planes from the ground. My camera roll probably gives it away.',
    alt: 'An airplane seen from below against a cloudy sky',
    swatches: ['#c9d8e6', '#8ea0b2', '#5d6875', '#1c2026']
  },
  {
    date: 'Oct 22, 2026',
    title: 'From my window',
    mobileNote: 'I took this from my room one evening. And yes, it really was that pink.',
    note: 'The view from my room one evening. And yes, the sky really was that pink.',
    alt: 'Lights in apartment windows beneath a pink evening sky',
    swatches: ['#f59bc9', '#d279a7', '#6f4460', '#17171a']
  },
  {
    date: 'Jan 18, 2026',
    title: 'Off the wishlist',
    mobileNote: 'I’d pictured these two on my desk for ages. Felt good to finally see them there.',
    note: "I'd wanted these two for the longest time. Finally picking them up myself felt pretty good.",
    alt: 'White keyboard and mouse on a black patterned desk mat',
    position: '50% 85%',
    rotateProof: true,
    swatches: ['#ecece9', '#9b9d9e', '#36383b', '#111214']
  }
].map((photo, index) => ({
  ...photo,
  src: 'assets/img/home/' + (index + 1) + '.webp',
  preview: 'assets/img/home/' + (index + 1) + '-preview.webp'
}));

function picture(item) {
  const frame = document.createElement('span');
  frame.className = 'picture';
  const img = new Image();
  img.alt = '';
  img.decoding = 'sync';
  img.draggable = false;
  img.src = item.src;
  frame.append(img);
  return frame;
}

const galleryWrap = find('.gallery');
const strip = find('.filmstrip');
const snapFinePointer = matchMedia('(hover: hover) and (pointer: fine)');
const snapCards = [];

gallery.forEach((photo, index) => {
  const card = document.createElement('div');
  card.className = 'snapshot';
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-pressed', 'false');
  card.setAttribute('aria-label', 'Flip photo ' + (index + 1) + ': ' + photo.title);

  const tilt = document.createElement('div');
  tilt.className = 'snap-tilt';

  const flipper = document.createElement('div');
  flipper.className = 'snap-flipper';

  // Front face (pure clean photograph, zero hover glow)
  const front = document.createElement('div');
  front.className = 'snap-face snap-front';
  const frontImg = new Image();
  frontImg.loading = 'lazy';
  frontImg.alt = photo.alt;
  frontImg.draggable = false;
  frontImg.decoding = 'sync';
  if (photo.position) frontImg.style.objectPosition = photo.position;
  frontImg.src = photo.preview;
  front.append(frontImg);

  // Back face (Date + clean inset proof + 4-tone color bar + title & story + Tap to flip)
  const back = document.createElement('div');
  back.className = 'snap-face snap-back';

  const dateEl = document.createElement('time');
  dateEl.className = 'snap-date';
  dateEl.textContent = photo.date;

  const proof = document.createElement('div');
  proof.className = 'snap-proof' + (photo.rotateProof ? ' is-rot90' : '');
  proof.setAttribute('aria-hidden', 'true');
  const proofImg = new Image();
  proofImg.alt = '';
  proofImg.draggable = false;
  proofImg.loading = 'lazy';
  if (!photo.rotateProof && photo.position) proofImg.style.objectPosition = photo.position;
  proofImg.src = photo.preview;
  proof.append(proofImg);

  const tones = document.createElement('div');
  tones.className = 'snap-tones';
  tones.setAttribute('aria-hidden', 'true');
  photo.swatches.forEach(color => {
    const seg = document.createElement('i');
    seg.style.background = color;
    tones.append(seg);
  });

  const copy = document.createElement('div');
  copy.className = 'snap-copy';
  const titleEl = document.createElement('strong');
  titleEl.textContent = photo.title;
  const noteEl = document.createElement('p');
  const updateNote = () => {
    noteEl.textContent = mobile.matches ? photo.mobileNote : photo.note;
  };
  updateNote();
  mobile.addEventListener('change', updateNote);
  noteEl.id = 'photo-note-' + index;
  copy.append(titleEl, noteEl);

  const foot = document.createElement('div');
  foot.className = 'snap-foot';
  const hint = document.createElement('span');
  hint.className = 'snap-hint';
  hint.textContent = 'Tap to flip';
  foot.append(hint);

  back.append(dateEl, proof, tones, copy, foot);
  flipper.append(front, back);
  tilt.append(flipper);
  card.append(tilt);

  let flipped = false;
  function setFlipped(next) {
    flipped = !!next;
    if (flipped) card.setAttribute('aria-describedby', noteEl.id);
    else card.removeAttribute('aria-describedby');
    card.classList.toggle('is-flipped', flipped);
    card.setAttribute('aria-pressed', String(flipped));
  }
  snapCards.push({card, setFlipped});

  // Elastic rubber-band peek drag on desktop mouse + native horizontal swipe scroll on mobile
  let drag = null;
  let resetTimer = 0;
  card.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    const allowDrag = snapFinePointer.matches && event.pointerType === 'mouse' && window.innerWidth > 1000;
    drag = {
      id: event.pointerId,
      sx: event.clientX,
      sy: event.clientY,
      startScroll: galleryWrap ? galleryWrap.scrollLeft : 0,
      moved: false,
      allowDrag
    };
    if (allowDrag) {
      clearTimeout(resetTimer);
      card.style.transition = '';
      card.setPointerCapture?.(event.pointerId);
    }
  });
  card.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.sx;
    const dy = event.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      if (drag.allowDrag) card.classList.add('is-grabbed');
    }
    if (!drag.moved || !drag.allowDrag) return;
    const ex = dx / (1 + Math.abs(dx) / 82);
    const ey = dy / (1 + Math.abs(dy) / 64);
    card.style.transform = 'translate3d(' + ex.toFixed(1) + 'px,' + ey.toFixed(1) + 'px,0)';
  });
  function clearSnapDrag() {
    if (!drag) return;
    const wasDrag = drag.allowDrag;
    drag = null;
    card.classList.remove('is-grabbed');
    if (wasDrag) {
      card.style.transition = 'transform .46s cubic-bezier(.22, 1.22, .36, 1)';
      card.style.transform = 'translate3d(0,0,0)';
      resetTimer = setTimeout(() => { card.style.transition = ''; card.style.transform = ''; }, 480);
    }
  }
  card.addEventListener('pointerup', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const scrolled = galleryWrap ? Math.abs(galleryWrap.scrollLeft - drag.startScroll) > 4 : false;
    const wasMoved = drag.moved || scrolled;
    clearSnapDrag();
    if (!wasMoved) setFlipped(!flipped);
  });
  card.addEventListener('pointercancel', clearSnapDrag);
  card.addEventListener('lostpointercapture', clearSnapDrag);
  card.addEventListener('keydown', event => {
    if (event.target !== card) return;
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      setFlipped(!flipped);
    }
  });

  strip.append(card);
});

// Compute exact desktop edge bleed once on layout/resize so Photo 1 & Photo 5 stay 100% readable when flipped,
// while keeping Mobile (<=1000px) and ultrawide screens completely symmetric.
function syncGalleryEdgeBleed() {
  if (!strip || !galleryWrap) return;
  if (window.innerWidth <= 1000 || find('#view-home')?.hidden) {
    strip.classList.remove('has-edge-bleed');
    strip.style.setProperty('--edge-bleed', '0px');
    return;
  }
  const first = snapCards[0]?.card;
  const last = snapCards[snapCards.length - 1]?.card;
  if (!first || !last) return;
  const vw = galleryWrap.clientWidth || window.innerWidth;
  // Measure symmetric strip overflow cleanly without being skewed by hover/drag transforms
  const cardW = first.offsetWidth;
  const gap = parseFloat(getComputedStyle(strip).columnGap || getComputedStyle(strip).gap) || 24;
  const totalW = cardW * snapCards.length + gap * (snapCards.length - 1);
  const rawBleed = Math.max(0, (totalW - vw) / 2);
  if (rawBleed > 4) {
    // Keep text cleanly ~7-9px from the viewport edge (accounting for .snap-back's own 15px padding).
    const safe = Math.max(0, Math.min(Math.round(rawBleed - 6), Math.round(cardW * 0.34)));
    strip.style.setProperty('--edge-bleed', safe + 'px');
    strip.classList.add('has-edge-bleed');
  } else {
    strip.classList.remove('has-edge-bleed');
    strip.style.setProperty('--edge-bleed', '0px');
  }
}

window.addEventListener('resize', syncGalleryEdgeBleed, {passive: true});
window.addEventListener('portfolio:navigate', () => {
  if (find('#view-home')?.hidden) {
    snapCards.forEach(({setFlipped}) => setFlipped(false));
  } else {
    requestAnimationFrame(syncGalleryEdgeBleed);
  }
});
syncGalleryEdgeBleed();

const caption = find('#caption');
const [previous, next] = all('.slide-buttons button');
let browseViewer;
function expand(item, browse) {
  browseViewer = browse;
  const frame = picture(item);
  frame.querySelector('img').alt = item.alt || item.title;
  const title = document.createElement('strong');
  title.textContent = item.title;
  const note = document.createElement('span');
  note.textContent = item.note;
  caption.replaceChildren(title, note);
  find('.viewer figure').replaceChildren(frame);
  find('.slide-buttons').hidden = !browse;
  if (!dialog.open) dialog.showModal();
}
function showPhoto(index) {
  expand({...gallery[index], note:'Photo ' + (index + 1) + ' of ' + gallery.length},
    change => showPhoto((index + change + gallery.length) % gallery.length));
}
function step(change) { browseViewer?.(change); }
previous.onclick = () => step(-1);
next.onclick = () => step(1);
find('.close').onclick = () => dialog.close();
dialog.addEventListener('click', e => {
  if (e.target === dialog || e.target.matches('figure')) dialog.close();
});
dialog.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') step(-1);
  if (e.key === 'ArrowRight') step(1);
});
let touch;
dialog.addEventListener('touchstart', e => { touch = e.touches.length === 1 ? e.touches[0] : null; }, { passive:true });
dialog.addEventListener('touchcancel', () => { touch = null; });
dialog.addEventListener('touchend', e => {
  if (!touch || e.touches.length) return;
  const dx = e.changedTouches[0].clientX - touch.clientX;
  const dy = e.changedTouches[0].clientY - touch.clientY;
  if (Math.abs(dx) > Math.max(42, Math.abs(dy))) step(dx > 0 ? -1 : 1);
  touch = null;
}, {passive:true});

navigate();

// Essentials: MacBook Air display (macOS 27 Golden Gate) + damped spring macOS dock.
(() => {
  const toolkit = find('.toolkit');
  if (!toolkit) return;
  const screen = toolkit.querySelector('.mba-screen');
  const appNameEl = toolkit.querySelector('#mba-app-name');
  const winEl = toolkit.querySelector('#mba-window');
  const winTitle = toolkit.querySelector('#mba-win-title');
  const winBody = toolkit.querySelector('#mba-win-body');
  const closeBtn = toolkit.querySelector('#mba-close');
  const minBtn = toolkit.querySelector('#mba-min');
  const expandBtn = toolkit.querySelector('#mba-expand');
  const menuItems = [...toolkit.querySelectorAll('.mba-mb-item')];
  const clockEl = toolkit.querySelector('#mba-clock');

  const stage = toolkit.querySelector('.tk-stage');
  const shelf = stage.querySelector('.tk-shelf');
  const dot = stage.querySelector('.tk-dot');
  const tip = stage.querySelector('.tk-tip');
  const revealWrap = toolkit.querySelector('.tk-reveal');
  const card = toolkit.querySelector('.tk-card');
  const detailsRoot = toolkit.querySelector('.tk-details');
  const nodes = [...stage.children].filter(el => el.classList.contains('tk-app') || el.classList.contains('tk-sep'));
  const apps = nodes.filter(el => el.classList.contains('tk-app'));
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

  // Live Dhaka date & time with ticking seconds for the macOS menu bar.
  const clockFmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
  const aboutSection = find('#view-about');
  function updateMacClock(force = false) {
    if (!clockEl) return;
    if (!force && (document.hidden || aboutSection?.hidden || mobile.matches)) return;
    try {
      const parts = clockFmt.formatToParts(new Date());
      const get = type => parts.find(p => p.type === type)?.value || '';
      clockEl.textContent = `${get('weekday')} ${get('day')} ${get('month')}\u00A0\u00A0${get('hour')}:${get('minute')}:${get('second')} ${get('dayPeriod')}`;
    } catch {}
  }
  updateMacClock(true);
  setInterval(() => updateMacClock(false), 1000);
  window.addEventListener('portfolio:navigate', () => updateMacClock(true));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateMacClock(true); });

  let pinnedIndex = -1;
  let shownIndex = -1;
  let rovingIndex = 0;
  let cardHovered = false;
  let hideTimer = 0;

  let mode = ''; // 'dock' | 'scroll'
  let stageWidth = 0;
  let base = 52;
  let gap = 10;
  let sepGap = 16;
  let padX = 14;
  let padTop = 10;
  let padBottom = 14;
  let maxScale = 1.66;
  let maxLift = 10;
  let influence = 164;

  // Static rest centers (never read from live DOM rects during motion -> zero jitter).
  const restCenters = new Float64Array(apps.length);
  let restLeft = 0;
  let restRight = 0;
  const liveCenters = new Float64Array(apps.length);
  const liveScales = new Float64Array(apps.length).fill(1);
  const scaleVel = new Float64Array(apps.length);
  let shelfLeft = 0;
  let shelfWidth = 0;

  // Spring-glided active dot & floating macOS tooltip coordinates.
  let dotX = 0;
  let dotVel = 0;
  let dotReady = false;
  let tipX = 0;
  let tipY = 0;
  let tipScale = .92;
  let tipVisible = false;

  let pointerInside = false;
  let pointerX = 0;
  let activity = 0;
  let hoverIndex = -1;
  let focusIndex = -1;
  let waveStart = 0;
  const waveDuration = 880;

  let rafId = 0;
  let resizeFrame = 0;
  let lastTime = 0;
  let blueprintTimer = 0;
  let introBounceTimer = 0;

  const detailsMap = new Map();
  for (const item of detailsRoot.children) detailsMap.set(item.dataset.tool, item);

  // Authentic macOS multi-hop gravity launch bounce.
  function bounce(app) {
    if (!motion.matches) return;
    const icon = app.querySelector('.tk-icon');
    if (!icon?.animate) return;
    for (const anim of icon.getAnimations()) anim.cancel();
    if (mode === 'scroll') {
      icon.animate([
        {transform: 'translateY(0) scale(1)', easing: 'cubic-bezier(.33,.66,.55,1)'},
        {transform: 'translateY(-14%) scale(1.03)', offset: .28, easing: 'cubic-bezier(.45,0,.67,.34)'},
        {transform: 'translateY(0) scale(.99)', offset: .56, easing: 'cubic-bezier(.33,.66,.55,1)'},
        {transform: 'translateY(-5%) scale(1.01)', offset: .76, easing: 'cubic-bezier(.45,0,.67,.34)'},
        {transform: 'translateY(0) scale(1)'}
      ], {duration: 500});
      return;
    }
    icon.animate([
      {transform: 'translateY(0) scale(1, 1)', easing: 'cubic-bezier(.28,.84,.42,1)'},
      {transform: 'translateY(-40%) scale(.97, 1.04)', offset: .26, easing: 'cubic-bezier(.55,.06,.68,.19)'},
      {transform: 'translateY(0) scale(1.04, .95)', offset: .52, easing: 'cubic-bezier(.28,.84,.42,1)'},
      {transform: 'translateY(-15%) scale(.99, 1.02)', offset: .70, easing: 'cubic-bezier(.55,.06,.68,.19)'},
      {transform: 'translateY(0) scale(1.02, .98)', offset: .84, easing: 'cubic-bezier(.28,.84,.42,1)'},
      {transform: 'translateY(-4%) scale(1, 1)', offset: .93, easing: 'ease-in'},
      {transform: 'translateY(0) scale(1, 1)'}
    ], {duration: 740});
  }

  function syncThemeChip() {
    for (const chip of toolkit.querySelectorAll('[data-action="theme"] use')) {
      chip.setAttribute('href', root.dataset.theme === 'dark' ? '#i-sun' : '#i-moon');
    }
  }

  function syncRoving() {
    apps.forEach((app, i) => {
      app.setAttribute('aria-pressed', i === pinnedIndex ? 'true' : 'false');
      app.tabIndex = i === rovingIndex ? 0 : -1;
    });
  }

  function showTool(index, {animateSwap = true} = {}) {
    clearTimeout(hideTimer);
    const app = index >= 0 ? apps[index] : null;
    const cat = app?.dataset.cat || '';
    menuItems.forEach(m => m.classList.toggle('is-lit', m.dataset.cat === cat));
    if (appNameEl) appNameEl.textContent = app ? (app.dataset.mb || app.getAttribute('aria-label')) : 'Essentials';

    if (app && mode === 'dock') {
      const pct = stageWidth ? ((liveCenters[index] || restCenters[index]) / stageWidth) * 100 : 50;
      winEl.style.setProperty('--win-ox', Math.max(15, Math.min(85, pct)).toFixed(1) + '%');
    }

    if (index < 0) {
      shownIndex = -1;
      screen.classList.remove('has-window');
      winEl.classList.remove('is-pinned', 'is-expanded');
      revealWrap.classList.remove('is-open');
      revealWrap.setAttribute('aria-hidden', 'true');
      return;
    }

    const changed = index !== shownIndex;
    shownIndex = index;
    winEl.classList.toggle('is-pinned', pinnedIndex === index);

    if (changed || !winBody.children.length || !card.children.length) {
      const detail = detailsMap.get(app.dataset.tool);
      if (!detail) return;

      // Desktop MacBook Air floating window content.
      const eyebrow = detail.querySelector('.tk-eyebrow');
      winTitle.textContent = eyebrow ? eyebrow.textContent : '';
      const iconBox = document.createElement('div');
      iconBox.className = 'mba-win-icon';
      iconBox.append(app.querySelector('.tk-icon').cloneNode(true));
      const winContent = detail.cloneNode(true);
      winContent.removeAttribute('data-tool');
      winContent.className = 'mba-win-content';
      winContent.querySelector('.tk-eyebrow')?.remove();
      winBody.replaceChildren(iconBox, winContent);
      if (animateSwap && motion.matches && mode === 'dock') {
        winBody.classList.remove('is-swapping');
        void winBody.offsetWidth;
        winBody.classList.add('is-swapping');
      }

      // Mobile frameless reveal content.
      const mobileBody = detail.cloneNode(true);
      mobileBody.removeAttribute('data-tool');
      mobileBody.className = 'tk-card-body';
      card.replaceChildren(mobileBody);
      if (animateSwap && motion.matches && mode === 'scroll') {
        card.classList.remove('is-swapping');
        void card.offsetWidth;
        card.classList.add('is-swapping');
      }
      syncThemeChip();
    }

    if (mode === 'scroll') {
      screen.classList.remove('has-window');
      revealWrap.classList.add('is-open');
      revealWrap.setAttribute('aria-hidden', 'false');
    } else {
      revealWrap.classList.remove('is-open');
      revealWrap.setAttribute('aria-hidden', 'true');
      screen.classList.add('has-window');
    }
  }

  function syncDisplay() {
    clearTimeout(hideTimer);
    const target = hoverIndex >= 0 ? hoverIndex : (focusIndex >= 0 ? focusIndex : pinnedIndex);
    if (target >= 0) {
      showTool(target);
      return;
    }
    if (cardHovered) return;
    // Brief grace delay lets a mouse glide from an icon up to the macOS window chips.
    hideTimer = setTimeout(() => {
      if (hoverIndex < 0 && focusIndex < 0 && pinnedIndex < 0 && !cardHovered) {
        showTool(-1);
      }
    }, 180);
  }

  function pin(index, {bounceIcon = false, focus = false, scroll = false} = {}) {
    clearTimeout(hideTimer);
    clearTimeout(introBounceTimer);
    pinnedIndex = index;
    if (index >= 0) rovingIndex = index;
    syncRoving();
    if (index >= 0) {
      if (bounceIcon) bounce(apps[index]);
      if (focus) apps[index].focus();
      showTool(index);
      if (mode === 'dock') {
        dot.classList.add('is-on');
        if (!motion.matches || !dotReady) {
          dotX = liveCenters[index];
          dotVel = 0;
          dotReady = true;
          render();
        } else {
          startLoop();
        }
      } else if (scroll && mode === 'scroll') {
        apps[index].scrollIntoView({behavior: motion.matches ? 'smooth' : 'auto', inline: 'center', block: 'nearest'});
      }
    } else {
      dot.classList.remove('is-on');
      dotReady = false;
      winEl.classList.remove('is-pinned', 'is-expanded');
      if (hoverIndex < 0 && focusIndex < 0) showTool(-1);
      else syncDisplay();
    }
  }

  function computeMetrics() {
    const width = stage.clientWidth;
    if (!width) return false;
    stageWidth = width;
    const wantsScroll = mobile.matches || width < 620;
    if (wantsScroll) {
      if (mode !== 'scroll') {
        stopLoop();
        mode = 'scroll';
        stage.classList.remove('is-ready');
        stage.classList.add('is-scroll');
        stage.style.height = '';
        for (const node of nodes) {
          node.style.transform = '';
          node.style.width = '';
          node.style.height = '';
        }
        shelf.style.cssText = '';
        dot.style.cssText = '';
        tip.classList.remove('is-on');
        tipVisible = false;
        dotReady = false;
        if (shownIndex >= 0) showTool(shownIndex, {animateSwap: false});
      }
      return true;
    }

    const prevMode = mode;
    mode = 'dock';
    stage.classList.remove('is-scroll');
    stage.classList.add('is-ready');

    // Scale base icon size smoothly for 15 icons + 3 separators with generous magnification headroom.
    base = Math.max(26, Math.min(47, Math.floor((width - 20) / 20.4)));
    gap = Math.max(5, Math.round(base * .145));
    sepGap = Math.max(9, Math.round(base * .22));
    padX = Math.max(9, Math.round(base * .23));
    padTop = Math.max(8, Math.round(base * .17));
    padBottom = Math.max(12, Math.round(base * .25));
    maxScale = motion.matches ? 1.72 : 1;
    maxLift = motion.matches ? Math.round(base * .14) : 0;
    influence = base * 2.75;

    const shelfHeight = base + padTop + padBottom;
    const stageHeight = Math.ceil(base * maxScale + maxLift + padBottom + 38);
    stage.style.height = stageHeight + 'px';
    shelf.style.height = shelfHeight + 'px';
    shelf.style.borderRadius = Math.round(shelfHeight * .28) + 'px';

    const sepHeight = Math.round(base * .72);
    const sepBottom = padBottom + Math.round((base - sepHeight) / 2);
    for (const node of nodes) {
      if (node.classList.contains('tk-app')) {
        node.style.width = base + 'px';
        node.style.height = base + 'px';
      } else {
        node.style.height = sepHeight + 'px';
        node.style.bottom = sepBottom + 'px';
      }
    }
    dot.style.bottom = Math.max(3, Math.round((padBottom - 4) / 2)) + 'px';
    dot.classList.toggle('is-on', pinnedIndex >= 0);

    // Compute static unmagnified icon centers once for oscillation-free magnification.
    let totalRest = padX * 2;
    nodes.forEach((node, idx) => {
      totalRest += node.classList.contains('tk-app') ? base : sepGap;
      if (idx < nodes.length - 1) totalRest += gap;
    });
    let cursor = (stageWidth - totalRest) / 2 + padX;
    let appIdx = 0;
    restLeft = cursor;
    nodes.forEach((node, idx) => {
      if (node.classList.contains('tk-app')) {
        restCenters[appIdx++] = cursor + base / 2;
        cursor += base;
      } else {
        cursor += sepGap;
      }
      if (idx < nodes.length - 1) cursor += gap;
    });
    restRight = cursor;
    dotReady = false;
    render();
    if (pinnedIndex >= 0) {
      dotX = liveCenters[pinnedIndex];
      dotVel = 0;
      dotReady = true;
      dot.style.transform = `translate3d(${(dotX - 2).toFixed(2)}px,0,0)`;
    }
    if (prevMode === 'scroll' && shownIndex >= 0) showTool(shownIndex, {animateSwap: false});
    return true;
  }

  function render() {
    if (mode !== 'dock' || !stageWidth) return;
    let total = padX * 2;
    let appIdx = 0;
    nodes.forEach((node, idx) => {
      total += node.classList.contains('tk-app') ? base * liveScales[appIdx++] : sepGap;
      if (idx < nodes.length - 1) total += gap;
    });

    shelfWidth = total;
    shelfLeft = (stageWidth - total) / 2;
    shelf.style.width = shelfWidth.toFixed(2) + 'px';
    shelf.style.transform = `translate3d(${shelfLeft.toFixed(2)}px,0,0)`;

    let cursor = shelfLeft + padX;
    appIdx = 0;
    nodes.forEach((node, idx) => {
      if (node.classList.contains('tk-app')) {
        const s = liveScales[appIdx];
        const slotW = base * s;
        const center = cursor + slotW / 2;
        const lift = maxScale > 1 ? Math.max(0, (s - 1) / (maxScale - 1)) * maxLift : 0;
        liveCenters[appIdx] = center;
        node.style.transform = `translate3d(${(center - base / 2).toFixed(2)}px,${(-padBottom - lift).toFixed(2)}px,0) scale(${s.toFixed(4)})`;
        cursor += slotW;
        appIdx++;
      } else {
        const sepX = cursor + sepGap / 2;
        node.style.transform = `translate3d(${sepX.toFixed(2)}px,0,0)`;
        cursor += sepGap;
      }
      if (idx < nodes.length - 1) cursor += gap;
    });

    if (pinnedIndex >= 0) {
      const activeDotX = dotReady ? dotX : liveCenters[pinnedIndex];
      dot.style.transform = `translate3d(${(activeDotX - 2).toFixed(2)}px,0,0)`;
    }

    const tipIndex = hoverIndex >= 0 ? hoverIndex : focusIndex;
    if (tipIndex >= 0) {
      const label = apps[tipIndex].getAttribute('aria-label');
      if (tip.textContent !== label) tip.textContent = label;
      tip.style.transform = `translate3d(${tipX.toFixed(2)}px,${tipY.toFixed(2)}px,0) translateX(-50%) scale(${tipScale.toFixed(4)})`;
      tip.classList.add('is-on');
    } else {
      tip.classList.remove('is-on');
    }
  }

  function tick(now) {
    rafId = 0;
    if (mode !== 'dock') return;
    const dt = lastTime ? Math.min(.032, (now - lastTime) / 1000) : 1 / 60;
    lastTime = now;

    // Optional synthetic ripple wave triggered by the JavaScript chip.
    let waveActive = false;
    let waveX = 0;
    let waveAmp = 0;
    if (waveStart) {
      const p = (now - waveStart) / waveDuration;
      if (p < 1) {
        waveActive = true;
        waveX = restLeft - influence * .55 + p * (restRight - restLeft + influence * 1.1);
        waveAmp = Math.sin(Math.PI * p);
      } else {
        waveStart = 0;
      }
    }

    const targetActivity = pointerInside ? 1 : 0;
    const actAlpha = 1 - Math.exp(-(pointerInside ? 55 : 28) * dt);
    activity += (targetActivity - activity) * actAlpha;
    if (Math.abs(targetActivity - activity) < .001) activity = targetActivity;

    // Remap pointer proportionally onto unmagnified shelf coordinates so edge icons reach 100% peak without drift.
    const innerLive = Math.max(1, shelfWidth - padX * 2);
    const innerRest = Math.max(1, restRight - restLeft);
    const relX = (pointerX - (shelfLeft + padX)) / innerLive;
    const mappedX = restLeft + Math.max(-.15, Math.min(1.15, relX)) * innerRest;

    // Feather-light critically damped macOS spring (zeta = 0.995, 3 substeps for 60/120/144Hz zero-lag feel).
    const stiffness = 1150;
    const damping = 67.5;
    const subDt = dt / 3;
    let maxEnergy = Math.abs(targetActivity - activity);

    for (let i = 0; i < apps.length; i++) {
      let target = 1;
      if (motion.matches) {
        if (activity > .001) {
          const d = Math.abs(mappedX - restCenters[i]);
          if (d < influence) {
            const c = Math.cos((d / influence) * (Math.PI / 2));
            target = Math.max(target, 1 + (maxScale - 1) * activity * c * c);
          }
        }
        if (waveActive) {
          const dw = Math.abs(waveX - restCenters[i]);
          if (dw < influence * .95) {
            const cw = Math.cos((dw / (influence * .95)) * (Math.PI / 2));
            target = Math.max(target, 1 + (maxScale - 1) * .95 * waveAmp * cw * cw);
          }
        }
        if (!pointerInside && focusIndex === i) {
          target = Math.max(target, 1.24);
        }
      }

      let pos = liveScales[i];
      let vel = scaleVel[i];
      for (let s = 0; s < 3; s++) {
        const acc = (target - pos) * stiffness - vel * damping;
        vel += acc * subDt;
        pos += vel * subDt;
      }
      if (pos < .98) { pos = .98; vel = 0; }
      const err = Math.abs(target - pos);
      const speed = Math.abs(vel);
      if (err < .0005 && speed < .002) {
        liveScales[i] = target;
        scaleVel[i] = 0;
      } else {
        liveScales[i] = pos;
        scaleVel[i] = vel;
        maxEnergy = Math.max(maxEnergy, err + speed * .02);
      }
    }

    // Update live layout positions first so dot & tooltip target exact current icon centers.
    let total = padX * 2;
    let appIdx = 0;
    nodes.forEach((node, idx) => {
      total += node.classList.contains('tk-app') ? base * liveScales[appIdx++] : sepGap;
      if (idx < nodes.length - 1) total += gap;
    });
    let cursor = (stageWidth - total) / 2 + padX;
    appIdx = 0;
    nodes.forEach((node, idx) => {
      if (node.classList.contains('tk-app')) {
        const slotW = base * liveScales[appIdx];
        liveCenters[appIdx] = cursor + slotW / 2;
        cursor += slotW;
        appIdx++;
      } else {
        cursor += sepGap;
      }
      if (idx < nodes.length - 1) cursor += gap;
    });

    // Spring-glide the active running dot beneath the pinned icon.
    if (pinnedIndex >= 0) {
      const dotTarget = liveCenters[pinnedIndex];
      if (!dotReady || !motion.matches) {
        dotX = dotTarget;
        dotVel = 0;
        dotReady = true;
      } else {
        for (let s = 0; s < 3; s++) {
          const acc = (dotTarget - dotX) * 760 - dotVel * 55;
          dotVel += acc * subDt;
          dotX += dotVel * subDt;
        }
        const dotErr = Math.abs(dotTarget - dotX);
        if (dotErr < .08 && Math.abs(dotVel) < .5) {
          dotX = dotTarget;
          dotVel = 0;
        } else {
          maxEnergy = Math.max(maxEnergy, dotErr * .01);
        }
      }
    }

    // Identify closest icon for hover preview and floating macOS tooltip.
    const prevHover = hoverIndex;
    if (pointerInside) {
      let best = -1;
      let bestDist = Infinity;
      for (let i = 0; i < apps.length; i++) {
        const d = Math.abs(pointerX - liveCenters[i]);
        const reach = (base * liveScales[i] + gap) * .56;
        if (d <= reach && d < bestDist) {
          best = i;
          bestDist = d;
        }
      }
      hoverIndex = best;
    } else {
      hoverIndex = -1;
    }
    if (hoverIndex !== prevHover) syncDisplay();

    // Track & pop the floating macOS tooltip crisply above the hovered icon.
    const tipIndex = hoverIndex >= 0 ? hoverIndex : focusIndex;
    if (tipIndex >= 0) {
      const s = liveScales[tipIndex];
      const lift = maxScale > 1 ? Math.max(0, (s - 1) / (maxScale - 1)) * maxLift : 0;
      const targetTipX = liveCenters[tipIndex];
      const targetTipY = -(padBottom + base * s + lift + 12);
      const switched = hoverIndex !== prevHover;
      if (!tipVisible || switched || !motion.matches) {
        tipX = targetTipX;
        tipY = targetTipY;
        tipScale = !tipVisible && motion.matches ? .94 : 1;
        tipVisible = true;
      } else {
        const tAlpha = 1 - Math.exp(-65 * dt);
        tipX += (targetTipX - tipX) * tAlpha;
        tipY += (targetTipY - tipY) * tAlpha;
      }
      const sAlpha = 1 - Math.exp(-44 * dt);
      tipScale += (1 - tipScale) * sAlpha;
      if (Math.abs(1 - tipScale) < .002) tipScale = 1;
      else maxEnergy = Math.max(maxEnergy, Math.abs(1 - tipScale));
      if (Math.abs(targetTipX - tipX) > .2 || Math.abs(targetTipY - tipY) > .2) {
        maxEnergy = Math.max(maxEnergy, .01);
      }
    } else {
      tipVisible = false;
      tipScale = .94;
    }

    render();

    if (waveActive || maxEnergy > .0006) {
      rafId = requestAnimationFrame(tick);
    } else {
      lastTime = 0;
    }
  }

  function startLoop() {
    if (!rafId && mode === 'dock') rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastTime = 0;
    pointerInside = false;
    hoverIndex = -1;
    activity = 0;
    waveStart = 0;
    tipVisible = false;
    tipScale = .92;
    liveScales.fill(1);
    scaleVel.fill(0);
    dotVel = 0;
  }

  // Pointer tracking across the dock stage (mouse/fine pointer only).
  stage.addEventListener('pointermove', event => {
    if (mode !== 'dock' || event.pointerType !== 'mouse' || !finePointer.matches) return;
    const rect = stage.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const inHoriz = x >= shelfLeft - 14 && x <= shelfLeft + shelfWidth + 14;
    const inVert = y >= rect.height - (base * maxScale + maxLift + padBottom + 16) && y <= rect.height + 6;
    if (inHoriz && inVert) {
      pointerInside = true;
      pointerX = x;
      startLoop();
    } else if (pointerInside) {
      pointerInside = false;
      hoverIndex = -1;
      syncDisplay();
      startLoop();
    }
  });

  stage.addEventListener('pointerleave', () => {
    if (!pointerInside) return;
    pointerInside = false;
    hoverIndex = -1;
    syncDisplay();
    startLoop();
  });

  // Keep hovered tool open while moving onto the floating macOS window or mobile chips.
  for (const area of [winEl, revealWrap]) {
    area.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse') return;
      clearTimeout(hideTimer);
      cardHovered = true;
    });
    area.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'mouse') return;
      cardHovered = false;
      syncDisplay();
    });
  }

  // Traffic light buttons on the floating macOS window.
  closeBtn?.addEventListener('click', () => { cardHovered = false; pin(-1); });
  minBtn?.addEventListener('click', () => { cardHovered = false; pin(-1); });
  expandBtn?.addEventListener('click', () => { winEl.classList.toggle('is-expanded'); });

  apps.forEach((app, index) => {
    app.addEventListener('click', () => {
      if (pinnedIndex === index) pin(-1);
      else pin(index, {bounceIcon: true, scroll: true});
    });
    app.addEventListener('focus', () => {
      rovingIndex = index;
      syncRoving();
      if (app.matches(':focus-visible')) {
        focusIndex = index;
        syncDisplay();
        startLoop();
      }
    });
    app.addEventListener('blur', () => {
      if (focusIndex === index) {
        focusIndex = -1;
        syncDisplay();
        startLoop();
      }
    });
  });

  stage.addEventListener('keydown', event => {
    if (event.key === 'Escape' && pinnedIndex >= 0) {
      pin(-1);
      return;
    }
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    let next = rovingIndex;
    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = apps.length - 1;
    else next = (rovingIndex + (event.key === 'ArrowRight' ? 1 : -1) + apps.length) % apps.length;
    rovingIndex = next;
    syncRoving();
    apps[next].focus();
  });

  // Clicking outside the dock and tool readout unpins the active tool.
  document.addEventListener('pointerdown', event => {
    if (pinnedIndex < 0) return;
    if (stage.contains(event.target) || winEl.contains(event.target) || card.contains(event.target)) return;
    pin(-1);
  });

  // Creative actions on the HTML, CSS and JavaScript detail chips.
  for (const container of [winBody, card]) {
    container.addEventListener('click', event => {
      const btn = event.target.closest('button[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'theme') {
        switchTheme();
        syncThemeChip();
      } else if (action === 'wave') {
        if (mode === 'dock' && motion.matches) {
          waveStart = performance.now();
          startLoop();
        } else {
          apps.forEach((app, i) => setTimeout(() => bounce(app), i * 45));
        }
      } else if (action === 'blueprint') {
        clearTimeout(blueprintTimer);
        const next = !toolkit.classList.contains('is-blueprint');
        toolkit.classList.toggle('is-blueprint', next);
        if (next) blueprintTimer = setTimeout(() => toolkit.classList.remove('is-blueprint'), 1800);
      }
    });
  }

  for (const button of themeButtons) button.addEventListener('click', syncThemeChip);

  // Schedule metrics on next rAF so ResizeObserver never triggers Chromium loop notices.
  function scheduleMetrics() {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      computeMetrics();
    });
  }
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      if (stage.clientWidth && stage.clientWidth !== stageWidth) scheduleMetrics();
    }).observe(stage);
  }
  window.addEventListener('resize', scheduleMetrics);
  mobile.addEventListener('change', scheduleMetrics);
  motion.addEventListener('change', () => {
    clearTimeout(introBounceTimer);
    stopLoop();
    computeMetrics();
  });

  // Gentle rise-in + single subtle macOS hop on the first icon when scrolled into view.
  if ('IntersectionObserver' in window && motion.matches) {
    stage.classList.add('is-waiting');
    const reveal = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      stage.classList.add('is-rising');
      stage.classList.remove('is-waiting');
      stage.addEventListener('transitionend', () => stage.classList.remove('is-rising'), {once: true});
      reveal.disconnect();
      clearTimeout(introBounceTimer);
      introBounceTimer = setTimeout(() => {
        if (!motion.matches || pointerInside || pinnedIndex >= 0 || find('#view-about').hidden) return;
        bounce(apps[0]);
      }, 420);
    }, {threshold: .15});
    reveal.observe(stage);
  }

  window.addEventListener('portfolio:navigate', () => {
    clearTimeout(introBounceTimer);
    stopLoop();
    cardHovered = false;
    pin(-1);
    toolkit.classList.remove('is-blueprint');
    if (!find('#view-about').hidden) scheduleMetrics();
  });

  syncRoving();
  computeMetrics();
})();

const prints = [
  {name: 'Blue', label: 'Sample 1', file: 3, ink: '#0a84ff', stockA: '#2b95ff', stockB: '#0660d6', foot: '#09182e', palette: ['#0A84FF', '#2B95FF', '#2B3036']},
  {name: 'Red', label: 'Sample 2', file: 2, ink: '#ef3143', stockA: '#f54957', stockB: '#c41628', foot: '#280b10', palette: ['#EF3143', '#F54957', '#2A2A2E']},
  {name: 'Orange', label: 'Sample 3', file: 4, ink: '#ff7514', stockA: '#ff8a2b', stockB: '#d95404', foot: '#281307', palette: ['#FF7514', '#FF9A3C', '#2C2B29']},
  {name: 'Green', label: 'Sample 4', file: 1, ink: '#65b52e', stockA: '#7dc93d', stockB: '#4f9a20', foot: '#12210b', palette: ['#65B52E', '#7DC93D', '#272D26']}
].map(print => ({
  ...print,
  title: 'Brochure Designs',
  note: print.label + ' · Back and front covers',
  src: 'assets/img/brochure/project-brochure-' + print.file + '.jpg'
}));

const printCardShell = find('.print-card-shell');
const printStages = all('.print-card .print-stage, #view-brochure .print-stage');
const previewTemplate = find('#print-preview').content;
const printCardStage = find('.print-card .print-stage');
const printDetail = find('#view-brochure .print-stage');
const foldSlider = find('#br-slider');
const brPct = find('#br-pct');
const brPresets = all('#br-presets button[data-fold]');
const brDeck = find('#br-deck');
const brSwatches = find('#br-swatches');
const brSurfBtns = all('#br-surf button[data-surf]');
const brGuidesBtn = find('#br-guides');
const printFoldSeg = find('.print-fold-seg');
const printFoldBtns = printFoldSeg ? [...printFoldSeg.querySelectorAll('button')] : [];

const printState = new WeakMap();
const printFinePointer = matchMedia('(hover: hover) and (pointer: fine)');
const printMotionOk = matchMedia('(prefers-reduced-motion: no-preference)');

function applyPrintFold(stage, openVal) {
  const clamped = Math.max(0, Math.min(1, openVal));
  printState.set(stage, clamped);
  const closed = 1 - clamped;
  // Natural fold curve: 1 -> 0deg (flat), 0.72 -> -34deg (standing), 0 -> -170deg (closed cover)
  const foldDeg = -(105 * closed * closed + 65 * closed);
  const rad = Math.abs(foldDeg) * Math.PI / 180;
  // Smooth C1 centering: 0% when flat open, -25% when folded past 92deg
  const u = Math.min(1, rad / (Math.PI * 0.52));
  const smoothU = u * u * (3 - 2 * u);
  const tx = -25 * smoothU;
  // Dead straight (0deg) when fully Open (clamped = 1); gentle natural tilt when Standing
  const rz = -2.4 * Math.sin(clamped * Math.PI);
  const rx = 4.5 * closed + 4.0 * Math.sin(clamped * Math.PI);
  // Subtle natural valley shading on back cover; front inner crease fades cleanly to 0 when closed
  const shade = 0.08 + 0.64 * Math.sin(Math.min(Math.PI / 2, rad));
  const creaseOp = Math.max(0, Math.min(1, (clamped - 0.34) / 0.42));
  const spineOp = Math.max(0, Math.min(1, (0.38 - clamped) / 0.32));
  const edgeOp = clamped < 0.24 ? (1 - clamped / 0.24) : 0;
  const shScale = 0.52 + 0.48 * (1 - smoothU);

  stage.style.setProperty('--fold', foldDeg.toFixed(2) + 'deg');
  stage.style.setProperty('--tx', tx.toFixed(2) + '%');
  stage.style.setProperty('--rz', rz.toFixed(2) + 'deg');
  stage.style.setProperty('--rx', rx.toFixed(2) + 'deg');
  if (clamped >= 0.96) stage.style.setProperty('--ry', '0deg');
  stage.style.setProperty('--shade', shade.toFixed(3));
  stage.style.setProperty('--crease-op', creaseOp.toFixed(3));
  stage.style.setProperty('--spine-op', spineOp.toFixed(3));
  stage.style.setProperty('--edge-op', edgeOp.toFixed(3));
  stage.style.setProperty('--sh-scale', shScale.toFixed(3));

  const pill = stage.querySelector('.print-angle-pill');
  const labelText = clamped <= 0.08 ? 'Folded' : (clamped >= 0.94 ? 'Flat open' : Math.round(clamped * 100) + '% open');
  if (pill) pill.textContent = labelText;

  if (stage === printCardStage && printFoldSeg) {
    const step = clamped < 0.28 ? 0 : (clamped > 0.85 ? 2 : 1);
    printFoldSeg.style.setProperty('--step', step);
    printFoldBtns.forEach((btn, i) => btn.setAttribute('aria-pressed', i === step));
  }
  if (stage === printDetail) {
    const pct = Math.round(clamped * 100);
    if (foldSlider) {
      foldSlider.value = pct;
      foldSlider.setAttribute('aria-valuetext', labelText);
    }
    if (brPct) brPct.textContent = labelText;
    brPresets.forEach(btn => {
      const target = Number(btn.dataset.fold) / 100;
      btn.setAttribute('aria-pressed', String(Math.abs(clamped - target) < 0.08));
    });
  }
}

function paintPrint(stage, print, animate = false) {
  stage.dataset.design = print.name;
  stage.style.setProperty('--stock-a', print.stockA);
  stage.style.setProperty('--stock-b', print.stockB);
  const backImg = stage.querySelector('.print-art-back');
  const frontImg = stage.querySelector('.print-art-front');
  if (backImg) backImg.src = print.src;
  if (frontImg) frontImg.src = print.src;
  if (animate && printMotionOk.matches) {
    const paper = stage.querySelector('.print-paper');
    if (paper) {
      paper.classList.remove('is-swapping');
      void paper.offsetWidth;
      paper.classList.add('is-swapping');
    }
  }
}

function selectPrint(print, animate = true) {
  if (printCardShell) printCardShell.style.setProperty('--foot-bg', print.foot);
  for (const stage of printStages) {
    paintPrint(stage, print, animate);
    for (const swatch of stage.querySelectorAll('.print-options button')) {
      swatch.setAttribute('aria-pressed', swatch.value === print.name);
    }
  }
  if (brDeck) {
    for (const thumb of brDeck.querySelectorAll('.br-thumb')) {
      thumb.setAttribute('aria-pressed', String(thumb.dataset.sample === print.label));
    }
  }
  if (brSwatches) {
    brSwatches.replaceChildren(...print.palette.map(hex => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'br-sw-chip';
      chip.setAttribute('aria-label', 'Copy ' + hex);
      const dot = document.createElement('i');
      dot.style.background = hex;
      const lbl = document.createElement('span');
      lbl.textContent = hex;
      chip.append(dot, lbl);
      let copyTimer = 0;
      chip.addEventListener('click', () => {
        navigator.clipboard?.writeText(hex).catch(() => {});
        lbl.textContent = 'Copied';
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => { lbl.textContent = hex; }, 1100);
      });
      return chip;
    }));
  }
  const zoomBtn = printDetail?.querySelector('.print-zoom');
  if (zoomBtn) {
    zoomBtn.onclick = () => viewPrint(prints.indexOf(print));
    zoomBtn.setAttribute('aria-label', 'Enlarge ' + print.label + ' brochure');
  }
}

function viewPrint(index) {
  expand(prints[index], direction => viewPrint((index + direction + prints.length) % prints.length));
}

function wirePrintStage(stage) {
  const host = stage.querySelector('.br-scene-host') || stage;
  host.prepend(previewTemplate.cloneNode(true));
  const options = stage.querySelector('.print-options');
  if (options) {
    prints.forEach(print => {
      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.value = print.name;
      swatch.setAttribute('aria-label', print.label + ' brochure');
      swatch.style.setProperty('--ink-color', print.ink);
      swatch.onclick = () => selectPrint(print, true);
      options.append(swatch);
    });
  }

  const scene = stage.querySelector('.print-scene');
  const paper = stage.querySelector('.print-paper');
  let drag = null;

  scene.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startOpen: printState.get(stage) ?? 0.57,
      active: false
    };
    scene.setPointerCapture?.(event.pointerId);
  });

  scene.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) {
      if (!drag && event.pointerType === 'mouse' && printFinePointer.matches && printMotionOk.matches) {
        const curOpen = printState.get(stage) ?? 0.57;
        if (curOpen >= 0.96) {
          stage.style.setProperty('--ry', '0deg');
          return;
        }
        const rect = scene.getBoundingClientRect();
        if (rect.width > 0) {
          const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
          stage.classList.add('is-hover');
          stage.style.setProperty('--ry', (nx * 4.2).toFixed(2) + 'deg');
        }
      }
      return;
    }
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.active) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.15) {
        drag = null;
        return;
      }
      drag.active = true;
      stage.classList.remove('is-hover');
      stage.classList.add('dragging');
      stage.style.setProperty('--ry', '0deg');
    }
    const span = Math.max(140, paper.getBoundingClientRect().width * 0.72);
    applyPrintFold(stage, drag.startOpen - dx / span);
  });

  function endDrag(event) {
    if (!drag || (event && event.pointerId !== drag.id)) return;
    const wasActive = drag.active;
    drag = null;
    stage.classList.remove('dragging');
    if (wasActive) {
      const cur = printState.get(stage) ?? 0.57;
      if (cur < 0.14) applyPrintFold(stage, 0);
      else if (cur > 0.88) applyPrintFold(stage, 1);
    }
  }

  scene.addEventListener('pointerup', endDrag);
  scene.addEventListener('pointercancel', endDrag);
  scene.addEventListener('lostpointercapture', endDrag);
  scene.addEventListener('pointerleave', () => {
    if (!drag) {
      stage.classList.remove('is-hover');
      stage.style.setProperty('--ry', '0deg');
    }
  });
}

for (const stage of printStages) {
  wirePrintStage(stage);
}

if (brDeck) {
  prints.forEach(print => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'br-thumb';
    btn.dataset.sample = print.label;
    btn.style.setProperty('--sw', print.ink);
    const dot = document.createElement('i');
    dot.setAttribute('aria-hidden', 'true');
    const txt = document.createElement('span');
    txt.textContent = print.label;
    btn.append(dot, txt);
    btn.addEventListener('click', () => selectPrint(print, true));
    brDeck.append(btn);
  });
}

if (printDetail) {
  brSurfBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      printDetail.classList.remove('surf-dark', 'surf-light');
      if (btn.dataset.surf !== 'brand') printDetail.classList.add('surf-' + btn.dataset.surf);
      brSurfBtns.forEach(x => x.setAttribute('aria-pressed', String(x === btn)));
    });
  });
  brGuidesBtn?.addEventListener('click', () => {
    const on = printDetail.classList.toggle('show-guides');
    brGuidesBtn.setAttribute('aria-pressed', String(on));
  });
}

// Warm the remaining spreads on demand, without downloading them for unrelated pages.
// Always default the Projects card brochure to Open (straight) whenever entering Projects.
let printsPreloaded = false;
function warmPrints() {
  if (printsPreloaded || navigator.connection?.saveData) return;
  printsPreloaded = true;
  for (const print of prints) {
    const image = new Image();
    image.fetchPriority = 'low';
    image.src = print.src;
  }
}
for (const event of ['pointerenter', 'focusin', 'touchstart']) {
  printCardStage?.addEventListener(event, warmPrints, {once: true, passive: true});
}
function syncPrintsOnNavigate() {
  const onProjects = printCardStage && !printCardStage.closest('[hidden]');
  const onBrochure = printDetail && !printDetail.closest('[hidden]');
  if (!onProjects && !onBrochure) return;
  if (onBrochure) warmPrints();
  if (onProjects) {
    printCardStage.classList.remove('dragging', 'is-hover');
    printCardStage.style.setProperty('--ry', '0deg');
    applyPrintFold(printCardStage, 1);
  }
}
window.addEventListener('portfolio:navigate', syncPrintsOnNavigate);

selectPrint(prints[0], false);
if (printCardStage) applyPrintFold(printCardStage, 1);
syncPrintsOnNavigate();

printFoldBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    if (!printCardStage) return;
    printCardStage.classList.remove('dragging', 'is-hover');
    applyPrintFold(printCardStage, Number(btn.dataset.open));
  });
});

if (printDetail && foldSlider) {
  foldSlider.oninput = () => applyPrintFold(printDetail, Number(foldSlider.value) / 100);
  foldSlider.onpointerdown = event => {
    foldSlider.setPointerCapture(event.pointerId);
    printDetail.classList.add('dragging');
  };
  foldSlider.onlostpointercapture = () => printDetail.classList.remove('dragging');
  for (const button of all('[data-fold]')) {
    button.onclick = () => {
      printDetail.classList.remove('dragging');
      applyPrintFold(printDetail, Number(button.dataset.fold) / 100);
    };
  }
  applyPrintFold(printDetail, Number(foldSlider.value) / 100);
}

// Timeline: Branching Path SVG transit curve + smooth Currently Exploring disclosures
(() => {
  const view = find('#view-timeline');
  const stage = find('#br-stage');
  const svg = find('#br-svg');
  if (!view || !stage || !svg) return;

  const slots = new Map(all('#br-stage .br-slot').map(el => [el.dataset.id, el]));
  const desktopBranch = matchMedia('(min-width: 801px)');
  let trunkActive, branchActive, trunkLen = 0, branchLen = 0;
  let nodeEls = new Map();
  let whiskerEls = new Map();
  let traceFrac = {};
  let activeId = null;

  function drawGraph() {
    if (view.hidden || !desktopBranch.matches) return;
    const sr = stage.getBoundingClientRect();
    if (sr.width < 10) return;

    const cx = sr.width / 2;
    const spread = sr.width < 880 ? 18 : 22;
    const xEdu = cx - spread;
    const xLearn = cx + spread;

    const yOf = id => {
      const el = slots.get(id);
      const r = el.getBoundingClientRect();
      return (r.top - sr.top) + r.height / 2;
    };

    const yBBA    = yOf('bba');
    const yCS50   = yOf('cs50');
    const yHSC    = yOf('hsc');
    const yWeb    = yOf('webdev');
    const yDesign = yOf('design');
    const ySSC    = yOf('ssc');

    const yForkStart = Math.min(ySSC - 22, yDesign + 46);
    const trunkD = `M ${xEdu} ${ySSC} L ${xEdu} ${yBBA}`;
    const branchD = [
      `M ${xEdu} ${yForkStart}`,
      `C ${xEdu} ${yForkStart - 28}, ${xLearn} ${yDesign + 28}, ${xLearn} ${yDesign}`,
      `L ${xLearn} ${yCS50}`,
      `C ${xLearn} ${yCS50 - 30}, ${xEdu} ${yBBA + 30}, ${xEdu} ${yBBA}`
    ].join(' ');

    const nodes = [
      { id: 'bba',    x: xEdu,   y: yBBA,    side: 'left',  now: true },
      { id: 'cs50',   x: xLearn, y: yCS50,   side: 'right', now: false },
      { id: 'hsc',    x: xEdu,   y: yHSC,    side: 'left',  now: false },
      { id: 'webdev', x: xLearn, y: yWeb,    side: 'right', now: false },
      { id: 'design', x: xLearn, y: yDesign, side: 'right', now: false },
      { id: 'ssc',    x: xEdu,   y: ySSC,    side: 'left',  now: false }
    ];

    svg.setAttribute('viewBox', `0 0 ${sr.width} ${sr.height}`);
    svg.innerHTML = `
      <defs>
        <linearGradient id="br-ambient-grad" x1="0" y1="${yBBA}" x2="0" y2="${yBBA + 110}" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="var(--accent)"/>
          <stop offset="100%" stop-color="var(--line)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path class="br-path-base" d="${trunkD}"/>
      <path class="br-path-base" d="${branchD}"/>
      <path class="br-path-ambient" d="${trunkD}"/>
      <path class="br-path-ambient" d="${branchD}"/>
      <path class="br-path-active" id="br-trunk-lit" d="${trunkD}"/>
      <path class="br-path-active" id="br-branch-lit" d="${branchD}"/>
      ${nodes.map(n => {
        const wx2 = n.side === 'left' ? n.x - 18 : n.x + 18;
        return `
          <line class="br-whisker" data-whisker="${n.id}" x1="${n.x}" y1="${n.y}" x2="${wx2}" y2="${n.y}"/>
          <g data-node="${n.id}">
            <circle class="br-node-halo ${n.now ? 'is-now' : ''}" cx="${n.x}" cy="${n.y}" r="11"/>
            <circle class="br-node-circle ${n.now ? 'is-now' : ''}" cx="${n.x}" cy="${n.y}" r="${n.now ? 5 : 4.2}"/>
            <circle class="br-node-hit" cx="${n.x}" cy="${n.y}" r="15"/>
          </g>
        `;
      }).join('')}
    `;

    trunkActive = svg.querySelector('#br-trunk-lit');
    branchActive = svg.querySelector('#br-branch-lit');
    trunkLen = trunkActive.getTotalLength();
    branchLen = branchActive.getTotalLength();
    trunkActive.style.strokeDasharray = trunkLen;
    trunkActive.style.strokeDashoffset = trunkLen;
    branchActive.style.strokeDasharray = branchLen;
    branchActive.style.strokeDashoffset = branchLen;

    const fracAtY = (pathEl, totalLen, targetY) => {
      let lo = 0, hi = totalLen;
      for (let i = 0; i < 16; i++) {
        const mid = (lo + hi) / 2;
        if (pathEl.getPointAtLength(mid).y > targetY) lo = mid;
        else hi = mid;
      }
      return (lo + hi) / (2 * totalLen);
    };
    const forkTrunkFrac = fracAtY(trunkActive, trunkLen, yForkStart);
    traceFrac = {
      ssc:    { trunk: 0.001, branch: 0 },
      hsc:    { trunk: fracAtY(trunkActive, trunkLen, yHSC), branch: 0 },
      bba:    { trunk: 1, branch: 1 },
      design: { trunk: forkTrunkFrac, branch: fracAtY(branchActive, branchLen, yDesign) },
      webdev: { trunk: forkTrunkFrac, branch: fracAtY(branchActive, branchLen, yWeb) },
      cs50:   { trunk: forkTrunkFrac, branch: fracAtY(branchActive, branchLen, yCS50) }
    };

    nodeEls = new Map();
    whiskerEls = new Map();
    svg.querySelectorAll('[data-node]').forEach(g => {
      const id = g.dataset.node;
      nodeEls.set(id, g);
      g.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') highlight(id); });
      g.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') highlight(null); });
      g.addEventListener('click', () => slots.get(id)?.querySelector('a')?.focus());
    });
    svg.querySelectorAll('[data-whisker]').forEach(w => whiskerEls.set(w.dataset.whisker, w));
    if (activeId) highlight(activeId);
  }

  function highlight(id) {
    activeId = id;
    if (!desktopBranch.matches) return;
    stage.classList.toggle('is-hovering', Boolean(id));
    slots.forEach((el, k) => el.classList.toggle('is-active', k === id));
    nodeEls.forEach((g, k) => {
      g.querySelector('.br-node-circle').classList.toggle('is-lit', k === id);
      g.querySelector('.br-node-halo').classList.toggle('is-lit', k === id);
    });
    whiskerEls.forEach((w, k) => w.classList.toggle('is-lit', k === id));
    if (!trunkActive || !branchActive) return;
    if (!id || !traceFrac[id]) {
      trunkActive.classList.remove('is-lit');
      branchActive.classList.remove('is-lit');
      trunkActive.style.strokeDashoffset = trunkLen;
      branchActive.style.strokeDashoffset = branchLen;
      return;
    }
    const f = traceFrac[id];
    trunkActive.classList.toggle('is-lit', f.trunk > 0);
    trunkActive.style.strokeDashoffset = trunkLen * (1 - f.trunk);
    branchActive.classList.toggle('is-lit', f.branch > 0);
    branchActive.style.strokeDashoffset = branchLen * (1 - f.branch);
  }

  slots.forEach((el, id) => {
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') highlight(id); });
    el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') highlight(null); });
    el.addEventListener('focusin', () => highlight(id));
    el.addEventListener('focusout', e => {
      if (!el.contains(e.relatedTarget)) highlight(null);
    });
  });

  // Currently Exploring: Lively Feature Spotlight (hover + click + interactive scenes)
  const expStage = find('#exp-stage');
  const expRows = all('#exp-spotlight .exp-row');
  let expActive = '';
  let sceneTimer = 0;
  let sceneRaf = 0;

  function stopSceneLoop() {
    clearInterval(sceneTimer);
    cancelAnimationFrame(sceneRaf);
    sceneTimer = 0;
    sceneRaf = 0;
  }

  function renderExpScene(id) {
    if (!expStage) return;
    stopSceneLoop();

    if (id === 'ai') {
      const steps = [
        { num: '1', title: 'Draft layout & copy', tag: 'Design' },
        { num: '2', title: 'Build & refine code', tag: 'Iterate' },
        { num: '3', title: 'Human review & ship', tag: 'Final call' }
      ];
      expStage.innerHTML = `
        <div class="exp-scene">
          <div class="ai-runner">
            <div class="ai-bar">
              <span class="ai-bar-left"><span class="ai-kbd">⌘</span>Daily workflow</span>
              <span class="ai-status"><span class="ai-pulse-dot" aria-hidden="true"></span><span class="ai-status-text">Running</span></span>
            </div>
            <div class="ai-list">
              ${steps.map((s, i) => `
                <button type="button" class="ai-node" data-step="${i}">
                  <span class="ai-badge"><span>${s.num}</span><svg aria-hidden="true"><use href="#i-check"/></svg></span>
                  <span class="ai-node-title">${s.title}</span>
                  <span class="ai-node-tag">${s.tag}</span>
                  <span class="ai-node-prog" aria-hidden="true"></span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>`;

      const nodes = all('#exp-stage .ai-node');
      const statusText = find('#exp-stage .ai-status-text');
      let step = 0;
      const paintStep = idx => {
        step = idx;
        nodes.forEach((n, i) => {
          n.classList.remove('is-running', 'is-done');
          void n.offsetWidth;
          if (i < idx) n.classList.add('is-done');
          else if (i === idx) n.classList.add('is-running');
        });
        if (statusText) statusText.textContent = idx >= nodes.length ? 'Ready to ship' : `Step ${idx + 1} of 3`;
      };
      nodes.forEach((n, i) => n.addEventListener('click', () => paintStep(i)));
      paintStep(0);
      if (scrollLinkedHeader.matches) {
        sceneTimer = setInterval(() => {
          if (view.hidden || document.hidden) return;
          paintStep((step + 1) % (nodes.length + 1));
        }, 2150);
      }
      return;
    }

    if (id === 'ix') {
      // Real 60fps curve evaluators (t in [0..1] -> normalized position, spring overshoots > 1.0!)
      const evalLinear = t => t;
      const evalSmooth = t => 1 - Math.pow(1 - t, 3.2);
      const evalSpring = t => {
        if (t <= 0) return 0;
        if (t >= 1) return 1;
        // Underdamped harmonic oscillator: crisp overshoot (~1.16) & clean settle
        return 1 - Math.exp(-5.4 * t) * (Math.cos(10.8 * t) + 0.5 * Math.sin(10.8 * t));
      };

      const MODES = [
        { key: 'linear', label: 'Linear', dur: 640, fn: evalLinear, info: 'linear · constant' },
        { key: 'smooth', label: 'Smooth', dur: 580, fn: evalSmooth, info: 'ease-out · decel' },
        { key: 'spring', label: 'Spring', dur: 880, fn: evalSpring, info: 'spring · overshoot' }
      ];

      // Pre-sample crisp SVG curve path & area polygon in viewBox 320 x 84 (y=72 is 0.0, y=22 is 1.0, y<22 is overshoot!)
      const W = 320, Y0 = 72, Y1 = 22;
      const samplePath = fn => {
        const pts = [];
        for (let i = 0; i <= 60; i++) {
          const t = i / 60;
          const x = 6 + t * (W - 12);
          const y = Y0 - fn(t) * (Y0 - Y1);
          pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
        }
        return pts.join(' ');
      };
      const sampleArea = fn => `${samplePath(fn)} L ${W - 6} ${Y0} L 6 ${Y0} Z`;

      expStage.innerHTML = `
        <div class="exp-scene">
          <div class="ix-lab">
            <div class="ix-header">
              <span class="ix-hint"><span class="ix-hint-dot" aria-hidden="true"></span>Drag puck or switch curve</span>
              <span class="ix-live-num" id="ix-meta">${MODES[2].info}</span>
            </div>
            <div class="ix-track-box" id="ix-track">
              <div class="ix-rail" id="ix-rail">
                <div class="ix-ticks" aria-hidden="true">
                  <span class="is-end" style="left:8%"></span>
                  <span style="left:28%"></span>
                  <span style="left:48%"></span>
                  <span style="left:68%"></span>
                  <span class="is-end" style="left:88%"></span>
                </div>
                <span class="ix-rail-fill" id="ix-fill"></span>
                <span class="ix-ghost" data-g="0"></span>
                <span class="ix-ghost" data-g="1"></span>
                <span class="ix-ghost" data-g="2"></span>
                <span class="ix-ghost" data-g="3"></span>
                <span class="ix-puck" id="ix-puck"></span>
              </div>
            </div>
            <div class="ix-graph">
              <span class="ix-graph-label">target 1.0</span>
              <svg viewBox="0 0 320 84" aria-hidden="true">
                <defs>
                  <linearGradient id="ix-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="var(--accent)" stop-opacity=".22"/>
                    <stop offset="100%" stop-color="var(--accent)" stop-opacity="0"/>
                  </linearGradient>
                </defs>
                <line x1="6" y1="72" x2="314" y2="72" stroke="var(--line)" stroke-width="1"/>
                <line x1="6" y1="22" x2="314" y2="22" stroke="var(--accent)" stroke-width="1" stroke-dasharray="3 4" opacity=".4"/>
                <path id="ix-area" d="${sampleArea(evalSpring)}" fill="url(#ix-grad)" stroke="none"/>
                <path id="ix-curve" d="${samplePath(evalSpring)}" stroke="var(--accent)" stroke-width="2.2" fill="none"/>
                <line id="ix-scan" x1="6" y1="22" x2="6" y2="72" stroke="var(--accent)" stroke-width="1" stroke-dasharray="2 3" opacity=".55"/>
                <circle id="ix-play-halo" cx="6" cy="72" r="9" fill="var(--accent)" opacity=".22" stroke="none"/>
                <circle id="ix-play-dot" cx="6" cy="72" r="4.2" fill="var(--accent)" stroke="none"/>
              </svg>
            </div>
            <div class="ix-foot">
              <div class="ix-pills" role="group" aria-label="Motion curve">
                <span class="ix-pill-thumb" id="ix-pill-thumb" style="transform:translateX(200%)" aria-hidden="true"></span>
                <button type="button" data-idx="0">Linear</button>
                <button type="button" data-idx="1">Smooth</button>
                <button type="button" data-idx="2" class="is-on">Spring</button>
              </div>
              <button type="button" class="ix-replay" id="ix-replay" aria-label="Replay motion">
                <svg aria-hidden="true"><use href="#i-flip"/></svg>Replay
              </button>
            </div>
          </div>
        </div>`;

      const trackBox = find('#ix-track');
      const rail = find('#ix-rail');
      const fill = find('#ix-fill');
      const puck = find('#ix-puck');
      const ghosts = all('#exp-stage .ix-ghost');
      const areaEl = find('#ix-area');
      const curveEl = find('#ix-curve');
      const scanEl = find('#ix-scan');
      const playHalo = find('#ix-play-halo');
      const playDot = find('#ix-play-dot');
      const metaEl = find('#ix-meta');
      const pillThumb = find('#ix-pill-thumb');
      const pillBtns = all('#exp-stage .ix-pills button');
      const replayBtn = find('#ix-replay');

      let modeIdx = 2; // Start on Spring
      let fromVal = 0;
      let toVal = 1;
      let pos = 0;
      let animStart = 0;
      let paused = false;
      let dragging = false;
      let autoPauseUntil = 0;
      const trail = [0, 0, 0, 0, 0, 0, 0, 0];

      function triggerRun(nextTarget) {
        fromVal = pos;
        toVal = nextTarget;
        animStart = performance.now();
        paused = false;
      }

      function paintVisual(pNorm, tCurve, velocity) {
        if (!rail || !puck) return;
        const w = rail.clientWidth || 1;
        const toPx = v => (0.08 + v * 0.80) * w;
        const px = toPx(pNorm);
        const startPx = toPx(0);
        const stretch = Math.min(0.22, Math.abs(velocity) * 0.055);
        puck.style.transform = `translate3d(${px.toFixed(1)}px, -50%, 0) translateX(-50%) scale(${(1 + stretch).toFixed(3)}, ${(1 - stretch * 0.52).toFixed(3)})`;
        if (fill) {
          fill.style.left = Math.min(startPx, px).toFixed(1) + 'px';
          fill.style.width = Math.max(0, Math.abs(px - startPx)).toFixed(1) + 'px';
        }

        // Onion-skin ghost echoes show actual motion spacing
        trail.pop();
        trail.unshift(pNorm);
        ghosts.forEach((g, i) => {
          const gp = trail[(i + 1) * 2 - 1] ?? pNorm;
          const dist = Math.abs(gp - pNorm);
          const op = Math.min(0.32, dist * 1.45) * (1 - i * 0.2);
          g.style.opacity = op.toFixed(3);
          g.style.transform = `translate3d(${toPx(gp).toFixed(1)}px, -50%, 0) translateX(-50%) scale(${(0.92 - i * 0.12).toFixed(2)})`;
        });

        // Live synchronized playhead riding along the SVG curve
        const m = MODES[modeIdx];
        const cx = 6 + tCurve * (W - 12);
        const cy = Y0 - m.fn(tCurve) * (Y0 - Y1);
        scanEl?.setAttribute('x1', cx.toFixed(1));
        scanEl?.setAttribute('x2', cx.toFixed(1));
        scanEl?.setAttribute('y1', Math.min(cy, Y0).toFixed(1));
        playHalo?.setAttribute('cx', cx.toFixed(1));
        playHalo?.setAttribute('cy', cy.toFixed(1));
        playDot?.setAttribute('cx', cx.toFixed(1));
        playDot?.setAttribute('cy', cy.toFixed(1));
      }

      let lastPos = 0;
      function tick(now) {
        sceneRaf = requestAnimationFrame(tick);
        if (view.hidden) return;
        const m = MODES[modeIdx];
        if (dragging) {
          paintVisual(pos, Math.max(0, Math.min(1, pos)), pos - lastPos);
          lastPos = pos;
          return;
        }
        const elapsed = now - animStart;
        const t = Math.max(0, Math.min(1, elapsed / m.dur));
        const eased = m.fn(t);
        pos = fromVal + (toVal - fromVal) * eased;
        const vel = (pos - lastPos) * 16;
        lastPos = pos;
        paintVisual(pos, t, vel);

        // Auto-bounce back & forth calmly every ~1.5s if user isn't dragging
        if (scrollLinkedHeader.matches && !paused && t >= 1 && now > autoPauseUntil && elapsed > m.dur + 680) {
          triggerRun(toVal > 0.5 ? 0 : 1);
        }
      }

      function setMode(idx) {
        modeIdx = idx;
        const m = MODES[idx];
        pillBtns.forEach((b, i) => b.classList.toggle('is-on', i === idx));
        if (pillThumb) {
          pillThumb.style.transition = `transform ${m.dur * 0.65}ms ${idx === 0 ? 'linear' : idx === 1 ? 'cubic-bezier(.22,.76,.26,1)' : 'cubic-bezier(.22,1.28,.36,1)'}`;
          pillThumb.style.transform = `translateX(${idx * 100}%)`;
        }
        areaEl?.setAttribute('d', sampleArea(m.fn));
        curveEl?.setAttribute('d', samplePath(m.fn));
        if (metaEl) metaEl.textContent = m.info;
        pos = 0;
        lastPos = 0;
        trail.fill(0);
        triggerRun(1);
      }

      pillBtns.forEach((b, i) => b.addEventListener('click', () => setMode(i)));
      replayBtn?.addEventListener('click', () => {
        pos = 0;
        lastPos = 0;
        trail.fill(0);
        triggerRun(1);
      });

      // Drag or click anywhere on the physics rail!
      const fracFromEvent = e => {
        const r = rail.getBoundingClientRect();
        const raw = (e.clientX - r.left) / (r.width || 1);
        return Math.max(-0.08, Math.min(1.12, (raw - 0.08) / 0.80));
      };
      let dragStartX = 0;
      let dragMoved = false;
      trackBox?.addEventListener('pointerdown', e => {
        dragging = true;
        dragMoved = false;
        dragStartX = e.clientX;
        trackBox.classList.add('is-dragging');
        trackBox.setPointerCapture(e.pointerId);
        pos = fracFromEvent(e);
      });
      trackBox?.addEventListener('pointermove', e => {
        if (!dragging) return;
        if (Math.abs(e.clientX - dragStartX) > 3) dragMoved = true;
        pos = fracFromEvent(e);
      });
      const releaseDrag = e => {
        if (!dragging) return;
        dragging = false;
        trackBox.classList.remove('is-dragging');
        autoPauseUntil = performance.now() + 2600;
        const target = dragMoved ? (pos >= 0.5 ? 1 : 0) : (toVal > 0.5 ? 0 : 1);
        triggerRun(target);
      };
      trackBox?.addEventListener('pointerup', releaseDrag);
      trackBox?.addEventListener('pointercancel', releaseDrag);

      triggerRun(1);
      sceneRaf = requestAnimationFrame(tick);
      return;
    }

    if (id === 'mob') {
      const screens = [
        { kicker: 'Layout', title: 'Thumb-zone spacing', toggle: 'Safe-area padding', on: true },
        { kicker: 'React Native', title: 'Touch-first flows', toggle: 'Gesture navigation', on: true },
        { kicker: 'iOS Polish', title: 'Fluid transitions', toggle: 'Haptic feedback', on: false }
      ];
      expStage.innerHTML = `
        <div class="exp-scene">
          <div class="mob-frame">
            <div class="mob-status">
              <span>9:41</span>
              <span class="mob-island" aria-hidden="true"></span>
              <span class="mob-sig" aria-hidden="true"><i></i><i></i><i></i></span>
            </div>
            <div class="mob-view" id="mob-view"></div>
            <div class="mob-tabs" id="mob-tabs">
              <span class="mob-tab-ind" id="mob-tab-ind" aria-hidden="true"></span>
              <button type="button" class="is-on">Layout</button>
              <button type="button">Native</button>
              <button type="button">Touch</button>
            </div>
            <span class="mob-home-bar" aria-hidden="true"></span>
          </div>
        </div>`;

      const screenBox = find('#mob-view');
      const ind = find('#mob-tab-ind');
      const tabBtns = all('#mob-tabs button');
      let tabIdx = 0;
      let userTouched = false;

      const showTab = idx => {
        tabIdx = idx;
        const s = screens[idx];
        tabBtns.forEach((b, i) => b.classList.toggle('is-on', i === idx));
        if (ind) ind.style.transform = `translateX(${idx * 100}%)`;
        if (!screenBox) return;
        screenBox.innerHTML = `
          <div class="mob-kicker">${s.kicker}</div>
          <div class="mob-head">${s.title}</div>
          <div class="mob-toggle-row">
            <span>${s.toggle}</span>
            <button type="button" class="mob-switch ${s.on ? 'is-on' : ''}" aria-pressed="${s.on}" aria-label="${s.toggle}"><span></span></button>
          </div>`;
        const sw = screenBox.querySelector('.mob-switch');
        sw?.addEventListener('click', () => {
          userTouched = true;
          s.on = !s.on;
          sw.classList.toggle('is-on', s.on);
          sw.setAttribute('aria-pressed', String(s.on));
        });
      };

      tabBtns.forEach((b, i) => b.addEventListener('click', () => {
        userTouched = true;
        showTab(i);
      }));
      showTab(0);
      if (scrollLinkedHeader.matches) {
        sceneTimer = setInterval(() => {
          if (view.hidden || document.hidden || userTouched) return;
          showTab((tabIdx + 1) % screens.length);
        }, 2300);
      }
      return;
    }

    // Scene 4: Performance Marketing — animated funnel bars + hover-scrubbable curve
    const pts = [
      { x: 46,  y: 88, h: 28, stage: 'Creative', note: 'Hook & visual' },
      { x: 132, y: 66, h: 50, stage: 'Clicks',   note: 'Ad intent' },
      { x: 218, y: 44, h: 72, stage: 'Landing',  note: 'Page clarity' },
      { x: 304, y: 20, h: 96, stage: 'Outcome',  note: 'Measured result' }
    ];
    expStage.innerHTML = `
      <div class="exp-scene">
        <div class="mk-card">
          <div class="mk-top">
            <span class="mk-title"><span class="ai-pulse-dot" aria-hidden="true"></span><span id="mk-stage">${pts[3].stage}</span></span>
            <span class="mk-note" id="mk-note">${pts[3].note}</span>
          </div>
          <div class="mk-chart" id="mk-chart">
            <svg viewBox="0 0 350 124" aria-hidden="true">
              <defs>
                <linearGradient id="mk-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="var(--accent)" stop-opacity=".22"/>
                  <stop offset="100%" stop-color="var(--accent)" stop-opacity="0"/>
                </linearGradient>
              </defs>
              <line x1="0" y1="116" x2="350" y2="116" stroke="var(--line)" stroke-width="1"/>
              <line x1="0" y1="68" x2="350" y2="68" stroke="var(--line)" stroke-width="1" stroke-dasharray="3 4"/>
              ${pts.map((p, i) => `<rect class="mk-bar ${i === 3 ? 'is-on' : ''}" x="${p.x - 24}" y="${116 - p.h}" width="48" height="${p.h}" rx="7"/>`).join('')}
              <path d="M 46 88 C 84 82, 98 72, 132 66 C 170 59, 184 50, 218 44 C 254 37, 274 26, 304 20 L 304 116 L 46 116 Z" fill="url(#mk-area)" stroke="none"/>
              <path class="mk-curve-draw" d="M 46 88 C 84 82, 98 72, 132 66 C 170 59, 184 50, 218 44 C 254 37, 274 26, 304 20"/>
              <line id="mk-guide" x1="304" y1="20" x2="304" y2="116" stroke="var(--accent)" stroke-width="1.2" stroke-dasharray="3 3" opacity=".6"/>
              <circle id="mk-halo" cx="304" cy="20" r="10" fill="var(--accent)" opacity=".22" stroke="none"/>
              <circle id="mk-dot" cx="304" cy="20" r="4.5" fill="var(--accent)" stroke="none"/>
            </svg>
          </div>
          <div class="mk-axis" id="mk-axis">
            ${pts.map((p, i) => `<button type="button" class="${i === 3 ? 'is-on' : ''}">${p.stage}</button>`).join('')}
          </div>
        </div>
      </div>`;

    const chart = find('#mk-chart');
    const guide = find('#mk-guide');
    const halo = find('#mk-halo');
    const dot = find('#mk-dot');
    const stg = find('#mk-stage');
    const note = find('#mk-note');
    const bars = all('#exp-stage .mk-bar');
    const axisBtns = all('#mk-axis button');
    let curPt = 0;
    let scrubbed = false;

    const setPt = idx => {
      curPt = idx;
      const p = pts[idx];
      guide?.setAttribute('x1', p.x); guide?.setAttribute('x2', p.x); guide?.setAttribute('y1', p.y);
      halo?.setAttribute('cx', p.x);  halo?.setAttribute('cy', p.y);
      dot?.setAttribute('cx', p.x);   dot?.setAttribute('cy', p.y);
      if (stg) stg.textContent = p.stage;
      if (note) note.textContent = p.note;
      bars.forEach((b, i) => b.classList.toggle('is-on', i === idx));
      axisBtns.forEach((b, i) => b.classList.toggle('is-on', i === idx));
    };

    chart?.addEventListener('pointermove', e => {
      scrubbed = true;
      const r = chart.getBoundingClientRect();
      const frac = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      setPt(Math.min(3, Math.round(frac * 3)));
    });
    axisBtns.forEach((b, i) => b.addEventListener('click', () => { scrubbed = true; setPt(i); }));
    setPt(0);
    if (scrollLinkedHeader.matches) {
      sceneTimer = setInterval(() => {
        if (view.hidden || document.hidden || scrubbed) return;
        setPt((curPt + 1) % pts.length);
      }, 1700);
    }
  }

  function selectExp(id) {
    if (!id || id === expActive) return;
    expActive = id;
    expRows.forEach(r => {
      const on = r.dataset.exp === id;
      r.classList.toggle('is-active', on);
      r.querySelector('.exp-btn')?.setAttribute('aria-selected', String(on));
    });
    renderExpScene(id);
  }

  expRows.forEach(row => {
    const id = row.dataset.exp;
    const btn = row.querySelector('.exp-btn');
    row.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse' && desktopBranch.matches) selectExp(id);
    });
    btn?.addEventListener('click', () => selectExp(id));
    btn?.addEventListener('focus', () => {
      if (btn.matches(':focus-visible')) selectExp(id);
    });
  });

  if (expRows.length) selectExp(expRows[0].dataset.exp);

  const scheduleDraw = () => requestAnimationFrame(drawGraph);
  new ResizeObserver(scheduleDraw).observe(stage);
  desktopBranch.addEventListener('change', () => {
    highlight(null);
    scheduleDraw();
  });
  window.addEventListener('portfolio:navigate', () => {
    highlight(null);
    if (view.hidden) {
      stopSceneLoop();
    } else {
      scheduleDraw();
      if (expActive) renderExpScene(expActive);
    }
  });
  document.fonts?.ready.then(scheduleDraw);
  scheduleDraw();
})();

// Mobile About -> Essentials: Full Titanium iPhone + Widget + Calendar + Slide-Up Sheet
(() => {
  const aboutView = find('#view-about');
  const screen = find('#ios-screen');
  const sheet = find('#ios-sheet');
  const backdrop = find('#ios-sheet-backdrop');
  const clockEl = find('#ios-clock');
  const calDay = find('#ios-cal-day');
  const calNum = find('#ios-cal-num');
  const calMY = find('#ios-cal-my');
  if (!aboutView || !screen || !sheet) return;

  const apps = all('#ios-ess .ios-app');
  const dockApps = all('#ios-ess .ios-dock .ios-app');
  const details = new Map(all('.tk-details [data-tool]').map(el => [el.dataset.tool, el]));
  let openTool = null;

  function paintClockAndCalendar() {
    const now = new Date();
    if (clockEl) {
      clockEl.textContent = new Intl.DateTimeFormat('en-US', {
        hour: 'numeric', minute: '2-digit', hour12: true
      }).format(now).replace(/\s*[AP]M$/i, '');
    }
    if (calDay) {
      calDay.textContent = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(now);
    }
    if (calNum) {
      calNum.textContent = String(now.getDate());
    }
    if (calMY) {
      calMY.textContent = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(now);
    }
  }
  paintClockAndCalendar();
  setInterval(() => { if (!document.hidden && !aboutView.hidden && mobile.matches) paintClockAndCalendar(); }, 15000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !aboutView.hidden && mobile.matches) paintClockAndCalendar();
  });

  function closeSheet() {
    openTool = null;
    screen.classList.remove('has-sheet');
    apps.forEach(a => a.removeAttribute('aria-pressed'));
  }

  function openSheet(btn) {
    const tool = btn.dataset.tool;
    if (openTool === tool) { closeSheet(); return; }
    const src = details.get(tool);
    if (!src) return;
    openTool = tool;

    const iconEl = btn.querySelector('.ios-icon');
    const eyebrow = src.querySelector('.tk-eyebrow')?.textContent || '';
    const title = src.querySelector('h3')?.textContent || btn.getAttribute('aria-label') || '';
    const desc = src.querySelector('p')?.textContent || '';
    const chipsClone = src.querySelector('.tk-chips')?.cloneNode(true);

    sheet.innerHTML = `
      <div class="ios-grabber" aria-hidden="true"></div>
      <div class="ios-sheet-head">
        <span class="${iconEl ? iconEl.className : 'ios-icon'} ios-sheet-ico">${iconEl ? iconEl.innerHTML : ''}</span>
        <div class="ios-sheet-meta">
          <span class="ios-sheet-eyebrow">${eyebrow}</span>
          <div class="ios-sheet-title">${title}</div>
        </div>
        <button type="button" class="ios-sheet-close" aria-label="Close"><svg aria-hidden="true"><use href="#i-xmark"/></svg></button>
      </div>
      <p class="ios-sheet-desc">${desc}</p>
    `;
    if (chipsClone) sheet.append(chipsClone);

    sheet.querySelector('.ios-sheet-close')?.addEventListener('click', closeSheet);
    sheet.querySelectorAll('[data-action]').forEach(act => {
      act.addEventListener('click', () => {
        const kind = act.dataset.action;
        if (kind === 'theme') switchTheme();
        else if (kind === 'blueprint') {
          closeSheet();
          screen.classList.add('is-blueprint');
          setTimeout(() => screen.classList.remove('is-blueprint'), 1800);
        } else if (kind === 'wave') {
          closeSheet();
          dockApps.forEach((d, idx) => {
            setTimeout(() => {
              d.classList.remove('is-wave');
              void d.offsetWidth;
              d.classList.add('is-wave');
            }, idx * 80);
          });
        }
      });
    });

    apps.forEach(a => a.setAttribute('aria-pressed', String(a === btn)));
    screen.classList.add('has-sheet');
  }

  apps.forEach(btn => btn.addEventListener('click', () => openSheet(btn)));
  backdrop?.addEventListener('click', closeSheet);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && openTool) closeSheet();
  });
  window.addEventListener('resize', () => {
    if (!mobile.matches) closeSheet();
  });
  window.addEventListener('portfolio:navigate', () => {
    closeSheet();
    if (!aboutView.hidden) paintClockAndCalendar();
  });
})();
