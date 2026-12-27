'use strict';

const find = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const theme = find('.theme');
const header = find('.header');
const dialog = find('.image-viewer');
const menu = find('#mobile-menu');
const menuToggle = find('.menu-toggle');

function paintTheme() {
  const dark = root.dataset.theme === 'dark';
  theme.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  find('meta[name="theme-color"]').content = dark ? '#000000' : '#ffffff';
}
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  paintTheme();
  // Commit palette changes before this frame paints. Leave gestures, folds
  // and page motion alone, and keep the usual easing on subsequent hovers.
  for (const animation of document.getAnimations()) {
    if (/color|shadow|fill|stroke/.test(animation.transitionProperty)) animation.finish();
  }
  try { localStorage.setItem('shafaex-theme', root.dataset.theme); } catch {}
});
paintTheme();

const titles = {
  home: '', about: 'About', projects: 'Projects', timeline: 'Timeline', contact: 'Contact',
  brochure: 'Corporate bi-fold', emotes: 'Emotes for Twitch'
};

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
  const keepVisible = scrollLinkedHeader.matches
    ? (homePage.hidden ? 0 : Math.max(116, portraitTravel))
    : Math.max(64, portraitTravel);
  const pinned = y <= keepVisible || menu.open || header.querySelector(':focus-visible');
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
window.addEventListener('pageshow', resetHeader);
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

// Projects follow document order unless their homepage placement is explicit.
const workList = find('.work-list');
const featuredWork = all('#view-projects [data-feature]');
featuredWork.sort((a,b) => (a.dataset.homeOrder || 0) - (b.dataset.homeOrder || 0));
for (const project of featuredWork) {
  const item = find('#work-entry').content.firstElementChild.cloneNode(true);
  const entry = item.querySelector('a');
  const cover = item.querySelector('.work-cover');
  const heading = project.querySelector('h2');
  item.querySelector('h3').textContent = project.dataset.featureTitle || heading.textContent.trim();
  item.querySelector('.entry-copy span').textContent = project.dataset.feature;

  if (project.id) {
    entry.href = paths.projects;
    entry.dataset.project = project.id;
  } else {
    const link = project.matches('a') ? project : project.querySelector('.project-heading a');
    entry.href = link.getAttribute('href');
    if (link.target) {
      entry.target = link.target;
      entry.rel = link.rel;
    }
  }
  if (project.dataset.thumbnail) {
    const image = new Image();
    image.alt = '';
    image.loading = 'lazy';
    image.src = project.dataset.thumbnail;
    cover.classList.add('web-cover');
    cover.append(image);
  } else if (project.id === 'rydeksa') {
    cover.classList.add('ryde-cover');
    cover.append(heading.querySelector('img').cloneNode());
  } else if (project.classList.contains('print-card')) {
    cover.classList.add('print-stage');
  } else if (project.classList.contains('emote-feature')) {
    cover.classList.add('emote-cover');
    for (const image of project.querySelectorAll('.cast img:nth-child(2), .cast img:nth-child(3)')) {
      cover.append(image.cloneNode());
    }
  }
  workList.append(item);
}

// A file opened directly in Finder has no server to resolve the public paths.
if (localFile) {
  for (const link of all('a[href^="/"]')) {
    const path = link.getAttribute('href');
    if (routes.has(path)) link.href = localPath(routes.get(path));
  }
}

// Use the same destinations and active state as the desktop links.
menuToggle.addEventListener('click', () => {
  menu.querySelector('nav').replaceChildren(...all('header nav a').map(link => link.cloneNode(true)));
  menu.showModal();
  menuToggle.setAttribute('aria-expanded', 'true');
});
menu.addEventListener('click', event => {
  if (event.target === menu || event.target.closest('button, a')) menu.close();
});
menu.addEventListener('close', () => menuToggle.setAttribute('aria-expanded', 'false'));
matchMedia('(max-width: 600px)').addEventListener('change', event => {
  if (!event.matches && menu.open) menu.close();
  resetHeader();
});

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
  if (menu.open) menu.close();
  menuToggle.querySelector('span').textContent = titles[active] || 'Home';
  all('.page').forEach(page => { page.hidden = page.id !== 'view-' + route; });
  all('header nav a').forEach(link => {
    if (link.getAttribute('href') === (localFile ? localPath(active) : paths[active])) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.title = (titles[route] ? titles[route] + ' - ' : '') + 'Shafayat Uddin';
  const featured = route === 'projects' ? document.getElementById(history.state?.project) : null;
  if (featured) {
    const fits = featured.offsetHeight + 84 <= innerHeight;
    featured.scrollIntoView({block: fits ? 'center' : 'start', behavior: 'instant'});
  } else window.scrollTo(0, 0);
  resetHeader();
  window.dispatchEvent(new Event('portfolio:navigate'));
  return featured?.querySelector('.film-poster') || featured || find('main');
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
    {opacity: 0, transform: 'translateY(7px)'},
    {opacity: 1, transform: 'none'}
  ], {duration: 290, easing: 'cubic-bezier(.22,.76,.26,1)'}));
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
    {opacity, transform}, {opacity: 0, transform: 'translateY(-3px)'}
  ], {duration: 105, easing: 'ease-in', fill: 'forwards'}));
  const exit = pageMotion[0];
  exit.onfinish = () => { if (exit === pageMotion[0]) showPage(); };
}
scrollLinkedHeader.addEventListener('change', () => {
  if (leaving) showPage();
  else pageMotion.forEach(animation => animation.cancel());
});
window.addEventListener('popstate', changePage);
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
  if (link.href !== location.href) history.pushState(link.dataset.project ? {project: link.dataset.project} : null, '', link.href);
  else if (history.state?.project) history.replaceState(null, '', link.href);
  else if (!scrollY) return;
  changePage();
});

const gallery = [
  {title:'In the sunlight', alt:'A closed laptop with a colorful cover in a patch of sunlight'},
  {title:'Sunset', alt:'An orange sunset above silhouetted treetops', position:'50% 68%'},
  {title:'Overhead', alt:'An airplane seen from below against a cloudy sky'},
  {title:'City at dusk', alt:'Lights in apartment windows beneath a pink evening sky'},
  {title:'At my desk', alt:'White keyboard and mouse on a black patterned desk mat', position:'50% 85%'}
].map((photo, index) => ({
  ...photo,
  src: 'IMG/web/home/' + (index + 1) + '.webp',
  preview: 'IMG/web/home/' + (index + 1) + '-preview.webp'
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

const strip = find('.filmstrip');
gallery.forEach((photo, index) => {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'snapshot';
  card.setAttribute('aria-label', 'Enlarge photo ' + (index + 1) + ': ' + photo.alt);
  const img = new Image();
  img.alt = '';
  img.draggable = false;
  img.decoding = 'sync';
  if (photo.position) img.style.objectPosition = photo.position;
  img.src = photo.preview;
  card.append(img);
  card.addEventListener('click', () => showPhoto(index));
  strip.append(card);
});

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

const toolkit = find('.toolkit');
let activeTool = null;

function revealTool(tool) {
  activeTool?.setAttribute('aria-expanded', 'false');
  activeTool = tool;
  activeTool?.setAttribute('aria-expanded', 'true');
}

for (const tool of toolkit.querySelectorAll('li button')) {
  tool.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') revealTool(tool);
  });
  tool.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && activeTool === tool) revealTool(null);
  });
  tool.addEventListener('click', event => {
    // A mouse already previews on hover. Taps and keyboard activation toggle.
    if (event.pointerType === 'mouse' && event.detail) return;
    revealTool(activeTool === tool ? null : tool);
  });
  tool.addEventListener('blur', () => {
    if (activeTool === tool) revealTool(null);
  });
}
document.addEventListener('pointerdown', event => {
  if (activeTool && !activeTool.contains(event.target)) revealTool(null);
});
window.addEventListener('portfolio:navigate', () => revealTool(null));

// Reveal each column on its own so stacked groups animate as they scroll into view.
if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const revealTools = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.replace('awaiting-reveal', 'entering');
      revealTools.unobserve(entry.target);
    }
  });
  for (const list of toolkit.querySelectorAll('ul')) {
    list.classList.add('awaiting-reveal');
    list.lastElementChild.addEventListener('animationend', () => list.classList.remove('entering'), {once: true});
    [...list.children].forEach((item, index) => item.style.setProperty('--order', index));
    revealTools.observe(list);
  }
}

// The first design also appears in Featured projects.
const prints = [
  {name: 'Green', file: 1, ink: '#65b52e', paper: '#71c42d', note: 'Green · Original mockup'},
  {name: 'Blue', file: 3, ink: '#008aff', paper: '#0977ff'},
  {name: 'Orange', file: 4, ink: '#ff7514', paper: '#ff6908'},
  {name: 'Red', file: 2, ink: '#ef3143', paper: '#ed2434'}
].map(print => ({
  ...print,
  title: 'Corporate bi-fold',
  note: print.note || print.name + ' · Back and front covers',
  src: 'IMG/Brochure/project-brochure-' + print.file + '.jpg'
}));

const printStages = all('.print-card .print-stage, #view-brochure .print-stage');
const printEntry = find('.entry .print-stage').closest('a');
const printThumb = printEntry.querySelector('.print-stage');
const previewTemplate = find('#print-preview').content;
printThumb.append(previewTemplate.querySelector('.print-paper').cloneNode(true));

function paintPrint(stage, print) {
  stage.dataset.design = print.name;
  stage.style.setProperty('--art', 'url("' + print.src + '")');
  stage.style.setProperty('--stock', print.paper);
}
paintPrint(printThumb, prints[0]);
printEntry.addEventListener('click', () => selectPrint(prints[0]));
const printDetail = find('#view-brochure .print-stage');
const foldSlider = find('.fold-controls input');
function selectPrint(print) {
  for (const stage of printStages) {
    paintPrint(stage, print);
    for (const swatch of stage.querySelectorAll('.print-options button')) {
      swatch.setAttribute('aria-pressed', swatch.value === print.name);
    }
  }
  printDetail.querySelector('.print-zoom').onclick = () => viewPrint(prints.indexOf(print));
  printDetail.querySelector('.print-zoom').setAttribute('aria-label', 'Enlarge ' + print.name.toLowerCase() + ' brochure');
}

function viewPrint(index) {
  expand(prints[index], direction => viewPrint((index + direction + prints.length) % prints.length));
}

for (const stage of printStages) {
  stage.append(previewTemplate.cloneNode(true));
  const options = stage.querySelector('.print-options');
  prints.forEach(print => {
    const swatch = document.createElement('button');
    swatch.type = 'button';
    swatch.value = print.name;
    swatch.setAttribute('aria-label', print.name + ' brochure');
    swatch.style.setProperty('--ink-color', print.ink);
    swatch.onclick = () => selectPrint(print);
    options.append(swatch);
  });
}
printDetail.insertAdjacentHTML('beforeend', '<button type="button" class="print-zoom"><svg aria-hidden="true"><use href="#i-expand"/></svg></button>');
selectPrint(prints[0]);

function setFold(value) {
  foldSlider.value = value;
  foldSlider.setAttribute('aria-valuetext', value + '% open');
  // Once the back panel is edge-on it is hidden behind the front cover.
  const angle = (1 - value / 100) * Math.PI / 2;
  printDetail.style.setProperty('--fold', -angle + 'rad');
  printDetail.style.setProperty('--offset', (Math.cos(angle) - 1) * 25 + '%');
  printDetail.style.setProperty('--shade', .05 + .28 * Math.sin(angle));
}
foldSlider.oninput = () => setFold(Number(foldSlider.value));
foldSlider.onpointerdown = event => {
  foldSlider.setPointerCapture(event.pointerId);
  printDetail.classList.add('dragging');
};
foldSlider.onlostpointercapture = () => printDetail.classList.remove('dragging');
for (const button of all('[data-fold]')) {
  button.onclick = () => {
    printDetail.classList.remove('dragging');
    setFold(Number(button.dataset.fold));
  };
}
setFold(Number(foldSlider.value));
