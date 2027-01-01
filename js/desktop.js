// Loaded only for the desktop About section. Each preview owns its session and
// releases its observers, media and animation frames when it leaves the screen.
function createDesktop(root, apps, onActive) {
  'use strict';
  const q = (sel) => root.querySelector(sel);
  const space = q('.mba-workspace'),
    panel = q('.su-panel'),
    title = q('.su-category'),
    bar = q('.su-header');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const [close, minimize, zoom] = q('.su-traffic').children;
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  function animate(el, frames, duration, delay = 0, easing = 'cubic-bezier(.19,.77,.24,1)') {
    if (!reduce.matches && el.animate) return el.animate(frames, { duration, delay, easing });
  }
  let active = null,
    visible = false,
    expanded = false,
    drag = null,
    x = 0,
    y = 0,
    moveAnim,
    swapAnim;
  const minimized = new Map();
  function position() {
    const limitX = Math.max(0, (space.clientWidth - panel.offsetWidth) / 2 - 5),
      limitY = Math.max(0, (space.clientHeight - panel.offsetHeight) / 2 - 5);
    panel.style.setProperty('--x', (expanded ? 0 : clamp(x, -limitX, limitX)) + 'px');
    panel.style.setProperty('--y', (expanded ? 0 : clamp(y, -limitY, limitY)) + 'px');
  }
  const viewer = q('.su-viewer'),
    controls = q('.su-controls');
  const glyphs = {
    film: 'M3 3h18v18H3zM7 3v18M17 3v18M3 8h4m10 0h4M3 16h4m10 0h4M7 12h10',
    timeline: 'M3 4h18v16H3zM3 14h18',
    bookmark: 'M6 3h12v18l-6-5-6 5z',
    nextFrame: 'M5 5l11 7-11 7zM19 5v14',
    backFrame: 'M19 5L8 12l11 7zM5 5v14',
    muted: 'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
    volume: 'M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
    move: 'M4 2l15 10-7 1.5L8 21z',
    hand: 'M7 11V5a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-13 4L2 12q0-3 3-1l2 2z',
    frame: 'M3 7h18M3 17h18M7 3v18M17 3v18',
    rect: 'M4 4h16v16H4z',
    type: 'M4 7V4h16v3M12 4v16M9 20h6',
    eye: 'M1 12q11-16 22 0-11 16-22 0z M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
    image: 'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M14 9h1',
    play: 'M6 3l14 9-14 9z',
    pause: 'M8 4v16m8-16v16',
    undo: 'M8 4L3 9l5 5M3 9h12a5 5 0 0 1 0 10h-4',
    left: 'M3 4h18v16H3zM10 4v16',
    right: 'M3 4h18v16H3zM15 4v16',
    down: 'M7 10l5 5 5-5',
    minus: 'M5 12h14',
    plus: 'M5 12h14M12 5v14',
    layers: 'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
    fit: 'M9 3H3v6M15 3h6v6M9 21H3v-6M15 21h6v-6',
    circle: 'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0',
    close: 'M5 5l14 14M5 19L19 5',
    check: 'M4 12l5 5L20 6',
    branch: 'M6 3v14M6 16q12 0 12-9M16 5a2 2 0 1 1 4 0 2 2 0 1 1-4 0M4 19a2 2 0 1 1 4 0 2 2 0 1 1-4 0'
  };
  const ico = (k) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    glyphs[k] +
    '"/></svg>';
  function el(name, cls = '', text = '') {
    const n = document.createElement(name);
    n.className = cls;
    n.textContent = text;
    return n;
  }
  function box(parent, cls = '', text = '') {
    const n = el('div', cls, text);
    parent.append(n);
    return n;
  }
  function button(parent, name, fn, icon = '', text = '', cls = '') {
    const n = el('button', 'ctl ' + cls);
    n.type = 'button';
    n.setAttribute('aria-label', name);
    if (icon) n.innerHTML = ico(icon);
    if (text) n.append(text);
    n.onclick = fn;
    parent.append(n);
    return n;
  }
  const press = (b, yes) => b.setAttribute('aria-pressed', String(yes));
  function field(parent, name, value, fn, type = 'text', min = 0, max = 100) {
    const n = el('input');
    n.setAttribute('aria-label', name);
    n.type = type;
    if (type === 'range' || type === 'number') {
      n.min = min;
      n.max = max;
    }
    n.value = value;
    n.oninput = () => fn(n.value);
    parent.append(n);
    return n;
  }
  const cache = new Map();
  let cleanup = () => {},
    esc = null;
  const symbols = {
    figma: 'Pera - Storefront',
    illustrator: 'Monarch.ai',
    photoshop: 'Blue Hour.psd',
    fcp: 'Last Train',
    excel: 'Roastery.xlsx',
    github: 'northstar / tide',
    html: 'journal.html',
    css: 'prism.css',
    js: 'particles.js',
    'react-native': 'iPhone • Interval',
    notion: 'Kyoto notebook',
    spotify: 'Field recordings',
    analytics: 'Google Analytics',
    ads: 'Google Ads',
    meta: 'Meta Business Suite'
  };
  const tau = Math.PI * 2,
    { sin, cos } = Math;
  function seed(n) {
    return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  function surface(w, h) {
    const n = el('canvas');
    n.width = w;
    n.height = h;
    return n;
  }
  function paintRect(c, x, y, w, h, fill, r = 0) {
    c.fillStyle = fill;
    if (!r) return c.fillRect(x, y, w, h);
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function disk(c, x, y, r, col) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  function gradient(c, x, y, w, h, ...cols) {
    const g = c.createLinearGradient(x, y, w, h);
    cols.forEach((v, i) => g.addColorStop(i / (cols.length - 1), v));
    return g;
  }
  function words(c, str, x, y, size, col, weight = 500, font = 'Helvetica Neue, Arial', limit = 1500) {
    c.fillStyle = col;
    c.font = weight + ' ' + size + 'px ' + font;
    c.fillText(str, x, y, limit);
  }
  function path(c, d, col) {
    c.fillStyle = col;
    c.fill(new Path2D(d));
  }
  function art(key) {
    if (cache.has(key)) return cache.get(key);
    const n = surface(1000, 1000),
      c = n.getContext('2d'),
      rnd = seed(222);
    if (key === 'can') {
      c.translate(500, 480);
      c.rotate(0.24);
      c.save();
      c.shadowColor = '#3e520a77';
      c.shadowBlur = 37;
      c.shadowOffsetX = 38;
      c.shadowOffsetY = 42;
      paintRect(c, -211, -400, 422, 837, '#526a12', 48);
      c.restore();
      const silver = gradient(
        c,
        -212,
        0,
        213,
        0,
        '#454843',
        '#faf9ed',
        '#afa999',
        '#fff',
        '#dddccf',
        '#727568',
        '#eff4ea',
        '#585b4e'
      );
      paintRect(c, -191, -432, 382, 891, silver, 30);
      paintRect(
        c,
        -215,
        -400,
        430,
        838,
        gradient(
          c,
          -215,
          0,
          215,
          0,
          '#6c8115',
          '#d9fc54',
          '#f4ff84',
          '#e2f84c',
          '#cae932',
          '#94b215',
          '#577209'
        ),
        46
      );
      paintRect(c, -195, -437, 390, 22, silver, 10);
      paintRect(c, -192, 442, 384, 14, silver, 6);
      c.fillStyle = '#192f0c';
      c.letterSpacing = '-12px';
      words(c, 'Pera', -194, 17, 199, '#17310d', 800, 'Arial', 380);
      c.letterSpacing = '0px';
      words(c, 'P E A R    +    L I M E', -140, 85, 25, '#31400b', 600);
      words(c, 'Sparkling water    •    330 ml', -144, 380, 22, '#324410');
      for (let j = 0; j < 10; j++) {
        c.save();
        c.translate(0, -236);
        c.rotate((j * tau) / 10);
        paintRect(c, -9, -82, 18, 80, '#2b410d', 9);
        c.restore();
      }
      for (let i = 0; i < 380; i++) {
        const x = rnd() * 396 - 198,
          y = rnd() * 771 - 375,
          r = 1 + 6 * rnd() ** 4;
        disk(c, x, y, r, '#37450129');
        disk(c, x - r * 0.23, y - r * 0.4, r * 0.39, '#ffffff7d');
      }
    } else if (key === 'wings') {
      c.translate(500, 500);
      const ink = '#171329';
      for (const flip of [1, -1]) {
        c.save();
        c.scale(flip, 1);
        path(
          c,
          'M-15 30C-120 -430 -540 -450 -476 -246Q-445 -57 -289 35C-474 151 -336 358 -210 352Q-74 346 -15 56Z',
          ink
        );
        for (let i = 0; i < 7; i++) {
          c.save();
          c.rotate(i * 0.186 - 0.13);
          c.scale(1 - i * 0.068, 1 - i * 0.07);
          path(c, 'M-48 -5 Q-446 -28 -403 -173 Q-369 -228 -48 -5Z', i % 2 ? '#ff5219' : '#ff9435');
          c.restore();
        }
        for (let i = 0; i < 6; i++) {
          c.save();
          c.rotate(-i * 0.215);
          c.scale(1 - i * 0.055, 1);
          path(c, 'M-39 43 Q-283 19 -316 110 Q-300 179 -39 43Z', i % 2 ? '#f65823' : '#ffa338');
          c.restore();
        }
        for (let i = 0; i < 9; i++) {
          disk(c, -435 + i * 28, -295 + Math.pow(i - 2, 2) * 2.55, 10 - i * 0.4, '#f9e8c1');
          disk(c, -319 + i * 23, 207 + sin(i * 0.29) * 109, 9, '#f9e8c1');
        }
        disk(c, -313, -192, 52, ink);
        disk(c, -313, -192, 34, '#8db9ff');
        disk(c, -313, -192, 22, ink);
        c.strokeStyle = ink;
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(0, -62);
        c.quadraticCurveTo(-9, -140, -87, -205);
        c.stroke();
        disk(c, -87, -205, 9, ink);
        c.restore();
      }
      paintRect(c, -18, -80, 36, 277, ink, 18);
      disk(c, 0, -82, 22, ink);
    } else if (key === 'header') {
      words(c, 'Pera', 23, 51, 42, '#153d24', 800);
      words(c, 'Flavors          Our story          Stockists', 343, 47, 19, '#153d24', 600);
      paintRect(c, 824, 7, 145, 60, '#153d24', 30);
      words(c, 'Bag  (0)', 866, 44, 19, '#fff');
      paintRect(c, 24, 90, 946, 1.5, '#153d2455');
    } else if (key === 'button') {
      paintRect(c, 0, 0, 980, 260, '#123e25', 130);
      words(c, 'Shop the pack', 112, 161, 84, '#fff', 600);
      words(c, '↗', 780, 173, 123, '#fff');
    } else {
      c.strokeStyle = '#28213e';
      c.lineWidth = 2;
      c.strokeRect(23, 23, 954, 954);
      words(c, 'LEPIDOPTERA', 55, 87, 24, '#211834', 600);
      words(c, 'PLATE   04', 803, 87, 24, '#211834', 600);
      words(c, 'Danaus plexippus', 55, 928, 26, '#211834', 500, 'Georgia');
      words(c, 'NORTH AMERICA', 749, 928, 23, '#211834', 600);
    }
    cache.set(key, n);
    return n;
  }
  function design(tool) {
    const layer = (name, key, x, y, w, h) => ({ name, key, type: 'image', x, y, w, h, hue: 0 });
    const txt = (name, text, x, y, w, h, color, font = 'Arial', weight = 700) => ({
      name,
      text,
      x,
      y,
      w,
      h,
      color,
      font,
      weight,
      type: 'type'
    });
    const bg = (color) => ({ name: 'Paper', type: 'rect', x: 0, y: 0, w: 960, h: 640, color });
    return {
      selected: tool === 'figma' ? 3 : 2,
      z: 1,
      items:
        tool === 'figma'
          ? [
              bg('#E2F6B6'),
              layer('Pear soda', 'can', 430, 99, 527, 527),
              txt('Second line', 'sparkle.', 49, 261, 406, 105, '#123E25'),
              txt('Headline', 'A little', 49, 166, 390, 105, '#123E25'),
              txt('Description', 'Real pears. A squeeze of lime.', 55, 406, 375, 23, '#123E25', 'Arial', 500),
              layer('Shop button', 'button', 55, 474, 208, 55),
              layer('Navigation', 'header', 28, 16, 910, 93)
            ]
          : [
              bg('#F8EFD8'),
              layer('Border', 'border', 0, 0, 960, 640),
              layer('Monarch', 'wings', 170, 49, 620, 513),
              txt('Species', 'The Monarch', 346, 533, 360, 43, '#19142D', 'Georgia', 500)
            ]
    };
  }
  function draw(c, s) {
    c.clearRect(0, 0, 960, 640);
    for (const a of s.items) {
      if (a.off) continue;
      c.save();
      c.translate(a.x + a.w / 2, a.y + a.h / 2);
      c.rotate(((a.angle || 0) * Math.PI) / 180);
      c.translate(-a.w / 2, -a.h / 2);
      c.globalAlpha = (a.alpha ?? 100) / 100;
      if (a.type === 'rect') paintRect(c, 0, 0, a.w, a.h, a.color);
      if (a.type === 'image') {
        if (a.hue) c.filter = 'hue-rotate(' + a.hue + 'deg)';
        const src = art(a.key);
        c.drawImage(
          src,
          0,
          0,
          1000,
          a.key === 'header' ? 102 : a.key === 'button' ? 265 : 1000,
          0,
          0,
          a.w,
          a.h
        );
      }
      if (a.type === 'type') {
        c.letterSpacing = -(a.h * 0.054) + 'px';
        words(c, a.text, 0, a.h * 0.86, a.h, a.color, a.weight || 500, a.font || 'Arial', a.w);
      }
      c.restore();
    }
  }
  const sessions = {};
  function editor(tool) {
    const s = (sessions[tool] ??= design(tool)),
      ai = tool !== 'figma',
      history = (s.undo ??= []);
    let mode = 'move',
      show = false,
      dx = 0,
      dy = 0,
      grab = null,
      assets = false;
    const name = symbols[tool],
      left = box(viewer, ai ? 'rail' : 'side'),
      stage = box(viewer, 'stage'),
      right = box(viewer, 'side inspect');
    const board = box(stage, 'artboard'),
      label = box(board, 'boardname', ai ? '01  -  Artboard 1' : 'Desktop  /  Home'),
      pic = el('canvas'),
      selection = box(board, 'box');
    pic.width = 1440;
    pic.height = 960;
    board.prepend(pic);
    pic.setAttribute('aria-label', name + ' artboard');
    const c = pic.getContext('2d');
    c.scale(1.5, 1.5);
    for (let i = 0; i < 4; i++) {
      const n = el('i');
      n.style.left = (i % 2) * 100 + '%';
      n.style.top = Math.floor(i / 2) * 100 + '%';
      selection.append(n);
    }
    const toolbar = ai ? left : box(stage, 'toolbox');
    function pop(side) {
      for (const other of [left, right]) if (other !== side) other.classList.remove('pop');
      side.classList.toggle('pop');
    }
    if (!ai) button(controls, 'Layers panel', () => pop(left), 'left', '', 'smallonly left');
    button(controls, 'Properties panel', () => pop(right), 'right', '', 'smallonly right');
    const present = button(controls, 'Present design', () => preview(!show), 'play');
    function preview(value) {
      show = value;
      viewer.classList.toggle('present', show);
      present.innerHTML = ico(show ? 'close' : 'play');
      present.setAttribute('aria-label', show ? 'Exit presentation' : 'Present design');
      left.classList.remove('pop');
      right.classList.remove('pop');
      fit();
    }
    esc = () => {
      if (show) {
        preview(false);
        return true;
      }
      return false;
    };
    const selected = () => s.items[s.selected];
    const snapshot = () => {
      history.push(JSON.stringify(s.items));
      if (history.length > 30) history.shift();
      undo.disabled = false;
    };
    const tools = {};
    function choose(value) {
      mode = value;
      Object.keys(tools).forEach((k) => press(tools[k], mode === k));
      stage.style.cursor = value === 'hand' ? 'grab' : 'default';
    }
    function select(i) {
      s.selected = i;
      choose('move');
      panels();
      paint();
    }
    function add(type) {
      snapshot();
      s.items.push({
        type,
        name: type === 'type' ? 'Text' : 'Rectangle',
        text: 'Text',
        x: 290,
        y: 278,
        w: 202,
        h: type === 'type' ? 68 : 106,
        color: type === 'type' ? '#FFFFFF' : '#FF672D'
      });
      select(s.items.length - 1);
      if (type === 'type') right.querySelector('[aria-label="Edit text"]')?.select();
    }
    for (const [key, caption] of [
      ['move', 'Move'],
      ['hand', 'Pan'],
      ['rect', 'Add rectangle'],
      ['type', 'Add text']
    ])
      tools[key] = button(
        toolbar,
        caption,
        () => (key === 'rect' || key === 'type' ? add(key) : choose(key)),
        key
      );
    if (!ai) toolbar.append(el('hr'));
    const undo = button(
      toolbar,
      'Undo',
      () => {
        if (!history.length) return;
        s.items = JSON.parse(history.pop());
        undo.disabled = !history.length;
        select(Math.min(s.selected, s.items.length - 1));
      },
      'undo'
    );
    undo.disabled = !history.length;
    button(toolbar, 'Zoom out', () => magnify(0.82), 'minus');
    const scale = button(toolbar, 'Fit canvas', () => magnify(0), 'fit');
    button(toolbar, 'Zoom in', () => magnify(1.22), 'plus');
    function magnify(f) {
      s.z = f ? clamp(s.z * f, 0.48, 3) : 1;
      if (!f) dx = dy = 0;
      fit();
    }
    function fit() {
      const foot = show || ai ? 0 : 48;
      const w =
        Math.min(stage.clientWidth - (show ? 10 : 44), (stage.clientHeight - foot - (show ? 10 : 50)) * 1.5) *
        (show ? 1 : s.z);
      board.style.width = Math.max(1, w) + 'px';
      board.style.height = Math.max(1, w / 1.5) + 'px';
      board.style.marginTop = (show ? 0 : dy) - foot / 2 + (!show ? 6 : 0) + 'px';
      board.style.marginLeft = (show ? 0 : dx) + 'px';
      const pct = right.querySelector('.pct');
      if (pct) pct.textContent = Math.round(w / 9.6) + '%';
    }
    function paint() {
      draw(c, s);
      const a = selected();
      selection.hidden = !!a.off || mode === 'hand';
      Object.assign(selection.style, {
        left: a.x / 9.6 + '%',
        top: a.y / 6.4 + '%',
        width: a.w / 9.6 + '%',
        height: a.h / 6.4 + '%',
        transform: 'rotate(' + (a.angle || 0) + 'deg)'
      });
    }
    function layers(parent) {
      let row = box(parent, 'row spread');
      row.append(el('b', '', 'Layers'), el('span', 'dim', String(s.items.length)));
      for (let i = s.items.length - 1; i >= 0; i--) {
        const a = s.items[i],
          line = box(parent, 'row');
        const b = button(
          line,
          'Select ' + a.name,
          () => {
            select(i);
            left.classList.remove('pop');
          },
          a.type,
          a.name,
          'layer'
        );
        press(b, s.selected === i);
        if (a.off) b.style.opacity = 0.45;
        const eye = button(
          line,
          (a.off ? 'Show ' : 'Hide ') + a.name,
          () => {
            snapshot();
            a.off = !a.off;
            panels();
            paint();
          },
          'eye'
        );
        eye.style.opacity = a.off ? 0.28 : 0.75;
      }
    }
    function panels() {
      if (!ai) {
        left.replaceChildren();
        const head = box(left, 'row spread');
        head.innerHTML = ico('layers');
        head.firstElementChild.replaceWith(active.querySelector('img').cloneNode());
        head.firstElementChild.className = 'logo';
        head.append(el('span', 'dim', 'Drafts'));
        box(left, 'doc', 'Pera - Storefront');
        const tabs = box(left, 'tabbar');
        for (const t of ['File', 'Assets'])
          press(
            button(
              tabs,
              t,
              () => {
                assets = t === 'Assets';
                panels();
              },
              '',
              t
            ),
            assets === (t === 'Assets')
          );
        if (assets) {
          const sec = box(left, 'section');
          box(sec, 'row', 'Local components');
          for (let i = 1; i < 5; i++)
            button(
              sec,
              'Insert ' + s.items[i].name,
              () => {
                snapshot();
                const item = { ...s.items[i] };
                item.x += 20;
                item.y += 26;
                item.off = false;
                s.items.push(item);
                select(s.items.length - 1);
              },
              s.items[i].type,
              s.items[i].name,
              'layer'
            );
        } else {
          const pages = box(left, 'section');
          pages.append(el('b', 'row', 'Pages'));
          box(pages, 'row', 'Shop');
          layers(box(left, 'section'));
        }
      }
      right.replaceChildren();
      const head = box(right, 'row spread'),
        a = selected();
      head.append(el('b', '', ai ? 'Properties' : 'Design'), el('span', 'dim pct'));
      const info = box(right, 'section'),
        r = box(info, 'row spread');
      r.append(el('b', '', a.name));
      button(
        r,
        'Toggle layer visibility',
        () => {
          snapshot();
          a.off = !a.off;
          panels();
          paint();
        },
        'eye'
      );
      function pair(row, key, label, min = -1200, max = 1920) {
        const group = box(row, 'pair');
        group.append(el('span', 'dim', label));
        const n = field(
          group,
          label,
          Math.round(a[key] ?? (key === 'alpha' ? 100 : 0)),
          (v) => {
            a[key] = clamp(+v, min, max);
            paint();
          },
          'number',
          min,
          max
        );
        n.onfocus = snapshot;
        n.onchange = () => (n.value = Math.round(a[key] || 0));
      }
      if (a.type === 'type') {
        const n = field(info, 'Edit text', a.text, (v) => {
          a.text = v;
          paint();
        });
        n.onfocus = snapshot;
        n.maxLength = 48;
        const r = box(info, 'row');
        for (const [key, choices, start] of [
          [
            'font',
            {
              'Helvetica Neue': 'Helvetica Neue',
              Arial: 'Arial',
              Georgia: 'Georgia',
              Menlo: 'Menlo',
              'Arial Black': 'Arial Black'
            },
            'Helvetica Neue'
          ],
          ['weight', { 400: 'Regular', 500: 'Medium', 600: 'Semibold', 700: 'Bold' }, 500]
        ]) {
          const select = el('select');
          select.setAttribute('aria-label', key === 'font' ? 'Font family' : 'Font weight');
          for (const k in choices) {
            const opt = el('option', '', choices[k]);
            opt.value = k;
            select.append(opt);
          }
          select.value = a[key] || start;
          select.onchange = () => {
            snapshot();
            a[key] = select.value;
            paint();
          };
          r.append(select);
        }
      }
      const pos = box(info, 'row');
      pair(pos, 'x', 'X');
      pair(pos, 'y', 'Y');
      const dims = box(info, 'row');
      pair(dims, 'w', 'W', 5);
      pair(dims, 'h', 'H', 5);
      const extra = box(info, 'row');
      pair(extra, 'angle', '°', -360, 360);
      pair(extra, 'alpha', '%', 0, 100);
      const fill = box(right, 'section'),
        h = box(fill, 'row spread');
      h.append(el('b', '', a.type === 'image' ? 'Hue' : 'Fill'));
      if (a.type === 'image') {
        const v = el('span', 'dim', a.hue + '°');
        h.append(v);
        const n = field(
          fill,
          'Hue rotation',
          a.hue,
          (val) => {
            a.hue = +val;
            v.textContent = val + '°';
            [...swatches.children].forEach((b, i) => press(b, a.hue === i * 51));
            paint();
          },
          'range',
          0,
          360
        );
        n.onpointerdown = snapshot;
      }
      const swatches = box(fill, 'swatches');
      for (const [i, col] of [
        '#FF6432',
        '#FFC93B',
        '#62CE91',
        '#269CFC',
        '#A478FF',
        '#FAF8F3',
        '#15151B'
      ].entries()) {
        const b = button(swatches, a.type === 'image' ? 'Hue ' + i * 51 + ' degrees' : 'Apply ' + col, () => {
          snapshot();
          if (a.type === 'image') a.hue = i * 51;
          else a.color = col;
          panels();
          paint();
        });
        b.style.backgroundColor = a.type === 'image' ? 'hsl(' + (i * 51 + (ai ? 20 : 75)) + ' 76% 58%)' : col;
        press(b, a.type === 'image' ? a.hue === i * 51 : a.color === col);
      }
      if (ai) layers(box(right, 'section'));
      else {
        const more = box(right, 'section more');
        more.style.flexDirection = 'column';
        more.append(el('b', 'row', 'Alignment'));
        const align = box(more, 'row');
        for (const [key, txt] of [
          ['x', 'Center X'],
          ['y', 'Center Y']
        ])
          button(
            align,
            txt,
            () => {
              snapshot();
              a[key] = ((key === 'x' ? 960 : 640) - a[key === 'x' ? 'w' : 'h']) / 2;
              panels();
              paint();
            },
            '',
            txt
          );
      }
      fit();
    }
    stage.onpointerdown = (e) => {
      if (e.target.closest('.toolbox,button') || e.button !== 0 || show) return;
      left.classList.remove('pop');
      right.classList.remove('pop');
      const rect = board.getBoundingClientRect(),
        k = 960 / rect.width,
        px = (e.clientX - rect.left) * k,
        py = (e.clientY - rect.top) * k;
      if (e.target.parentNode === selection) {
        const idx = [...selection.children].indexOf(e.target);
        grab = {
          id: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          k,
          corner: idx,
          original: { ...selected() }
        };
        stage.setPointerCapture(e.pointerId);
        return;
      }
      if (mode !== 'hand') {
        const i = s.items.findLastIndex((a) => {
          const t = ((a.angle || 0) * Math.PI) / 180,
            ux = px - a.x - a.w / 2,
            uy = py - a.y - a.h / 2;
          return (
            !a.off &&
            Math.abs(ux * cos(t) + uy * sin(t)) <= a.w / 2 &&
            Math.abs(uy * cos(t) - ux * sin(t)) <= a.h / 2
          );
        });
        if (i < 0) return;
        select(i);
      }
      const pan = mode === 'hand';
      grab = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        k,
        pan,
        x: pan ? dx : selected().x,
        y: pan ? dy : selected().y
      };
      stage.setPointerCapture(e.pointerId);
    };
    stage.onpointermove = (e) => {
      if (!grab || grab.id !== e.pointerId) return;
      const u = e.clientX - grab.startX,
        v = e.clientY - grab.startY;
      if (grab.pan) {
        dx = grab.x + u;
        dy = grab.y + v;
        fit();
        return;
      }
      if (!grab.moved) {
        snapshot();
        grab.moved = true;
      }
      const a = selected();
      if (grab.original) {
        const start = grab.original,
          rad = ((a.angle || 0) * Math.PI) / 180,
          co = Math.cos(rad),
          si = Math.sin(rad),
          sx = grab.corner % 2 ? 1 : -1,
          sy = grab.corner > 1 ? 1 : -1;
        a.w = clamp(Math.round(start.w + sx * (u * co + v * si) * grab.k), 5, 1920);
        a.h = clamp(Math.round(start.h + sy * (v * co - u * si) * grab.k), 5, 1920);
        const dw = a.w - start.w,
          dh = a.h - start.h;
        a.x = Math.round(start.x + (sx * dw * co - sy * dh * si - dw) / 2);
        a.y = Math.round(start.y + (sx * dw * si + sy * dh * co - dh) / 2);
        right.querySelector('[aria-label=W]').value = a.w;
        right.querySelector('[aria-label=H]').value = a.h;
      } else {
        a.x = Math.round(grab.x + u * grab.k);
        a.y = Math.round(grab.y + v * grab.k);
      }
      right.querySelector('[aria-label=X]').value = a.x;
      right.querySelector('[aria-label=Y]').value = a.y;
      paint();
    };
    stage.onlostpointercapture = () => (grab = null);
    const observer = new ResizeObserver(fit);
    observer.observe(stage);
    function keypress(e) {
      if (show || e.target.closest('input,select,textarea') || !visible) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo.click();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'v' || e.key === 'h') {
        choose(e.key === 'v' ? 'move' : 'hand');
        paint();
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && s.selected > 0) {
        e.preventDefault();
        snapshot();
        selected().off = true;
        panels();
        paint();
      }
    }
    panel.addEventListener('keydown', keypress);
    cleanup = () => {
      observer.disconnect();
      panel.removeEventListener('keydown', keypress);
    };
    choose(mode);
    panels();
    paint();
  }
  function launch(b) {
    cleanup();
    cleanup = () => {};
    esc = null;
    const tool = b.dataset.tool;
    panel.dataset.app = tool;
    panel.setAttribute('aria-label', b.getAttribute('aria-label') + ' window');
    title.replaceChildren();
    const logo = b.querySelector('img').cloneNode();
    logo.className = 'logo';
    logo.alt = '';
    title.append(logo, symbols[tool]);
    viewer.hidden = false;
    viewer.classList.remove('present');
    viewer.replaceChildren();
    controls.replaceChildren();
    if (['illustrator', 'figma'].includes(tool)) editor(tool);
    else other(tool);
  }
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && visible) {
      e.preventDefault();
      if (esc?.()) return;
      if (expanded) {
        resizePanel(false);
        zoom.focus({ preventScroll: true });
      } else hide(false);
    }
  });
  const btn = (p, t, fn, cls = '') => button(p, t, fn, '', t, cls);
  function range(p, label, v, min, max, fn) {
    const h = box(p, 'property', label),
      out = el('output', '', String(v));
    h.append(out);
    const n = field(
      p,
      label,
      v,
      (num) => {
        out.textContent = num;
        fn(+num);
      },
      'range',
      min,
      max
    );
    return n;
  }
  function tabs(p, names, selected, action) {
    const buttons = names.map((name) => btn(p, name, () => pick(name)));
    function pick(name) {
      buttons.forEach((b, i) => press(b, names[i] === name));
      action(name);
    }
    pick(selected);
    return pick;
  }
  function mountain(c, w, h) {
    const r = seed(765);
    paintRect(c, 0, 0, w, h, gradient(c, 0, 0, 0, h, '#1a1b53', '#7e78b1', '#ffbba8', '#fce6ce', '#6a7395'));
    for (let i = 0; i < 360; i++) disk(c, w * r(), h * 0.52 * r(), r() * 1.6, '#fff8');
    disk(c, w * 0.64, h * 0.29, w * 0.062, '#fff7d5');
    for (let j = 0; j < 8; j++) {
      const level = h * (0.38 + 0.078 * j);
      c.fillStyle = gradient(
        c,
        0,
        level - 120,
        0,
        level + 95,
        ['#ab839b', '#8b708c', '#79678b', '#574e78', '#403f68', '#343457', '#242641', '#10132a'][j],
        j < 4 ? '#f8bcae' : j < 6 ? '#8e7991' : '#25233e'
      );
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x <= w; x++) {
        const y =
          level +
          h *
            (0.098 * sin(x * 0.0047 + 3 * j) +
              0.027 * sin(x * 0.018 + j * 5) +
              0.012 * sin(x * 0.041 + j) +
              0.004 * sin(x * 0.21) +
              r() * 0.009);
        c.lineTo(x, y);
        if (j > 4 && r() < 0.24) {
          let b = (j - 4) * r() * h * 0.018;
          c.lineTo(x + 2, y - b);
          c.lineTo(x + 5, y + 4);
        }
      }
      c.lineTo(w, h);
      c.fill();
    }
    for (let i = 0; i < 100000; i++) {
      c.fillStyle = r() < 0.5 ? '#fff1' : '#0001';
      c.fillRect(w * r(), h * r(), 1, 1);
    }
  }
  function photoshop() {
    const s = (sessions.photoshop ??= {
      Exposure: 0,
      Contrast: 100,
      Saturation: 100,
      Temperature: 0,
      Zoom: 100,
      enabled: true
    });
    const main = box(viewer, 'col'),
      row = box(main, 'bar');
    row.append(el('b', '', 'Blue Hour.psd   (RGB/8)'));
    const area = box(main, 'split responsive'),
      stage = box(area, 'desk'),
      canvas = surface(1200, 800),
      c = canvas.getContext('2d');
    stage.append(canvas);
    const side = box(area, 'psprops tight');
    mountain(c, 1200, 800);
    function paint() {
      canvas.style.filter = s.enabled
        ? 'brightness(' +
          Math.pow(2, s.Exposure / 100) +
          ') contrast(' +
          s.Contrast +
          '%) saturate(' +
          s.Saturation +
          '%) hue-rotate(' +
          s.Temperature +
          'deg)'
        : 'none';
      canvas.style.transform = 'scale(' + s.Zoom / 100 + ')';
      pct.textContent = s.Zoom + '%';
      press(compare, !s.enabled);
    }
    const pct = el('span');
    row.append(pct);
    const compare = btn(row, 'Original', () => {
      s.enabled = !s.enabled;
      paint();
    });
    btn(row, 'Reset', () => {
      delete sessions.photoshop;
      launch(active);
    });
    side.append(el('b', 'row', 'Histogram'));
    const hist = surface(256, 80),
      hc = hist.getContext('2d');
    hist.className = 'hist';
    side.append(hist);
    const data = c.getImageData(0, 0, 1200, 800).data;
    hc.globalCompositeOperation = 'screen';
    for (let j = 0; j < 3; j++) {
      const counts = Array(256).fill(0);
      for (let i = j; i < data.length; i += 16) counts[data[i]]++;
      hc.fillStyle = ['#e2575f', '#49c671', '#497ee5'][j];
      counts.forEach((n, k) => hc.fillRect(k, 80, 1, -Math.sqrt(n) * 1.72));
    }
    side.append(el('b', 'row', 'Adjustments'));
    for (const [k, a, b] of [
      ['Exposure', -110, 110],
      ['Contrast', 20, 190],
      ['Saturation', 0, 220],
      ['Temperature', -65, 65],
      ['Zoom', 65, 195]
    ])
      range(side, k, s[k], a, b, (v) => {
        s[k] = v;
        if (k !== 'Zoom') s.enabled = true;
        paint();
      });
    paint();
  }
  // Render the three parallax layers once instead of drawing thousands of
  // windows again for every frame and every thumbnail in the timeline.
  function skyline() {
    if (cache.has('skyline')) return cache.get('skyline');
    const random = seed(91);
    const layers = ['#643886', '#392867', '#141638'].map((color, j) => {
      const layer = surface(960 + 12 * (7 + j * 12), 480);
      const ctx = layer.getContext('2d');
      for (let i = 0; i < 55; i++) {
        const x = i * 45;
        const y = 136 + j * 92 + 135 * random();
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 47, 480);
        ctx.fillRect(x + 12, y - random() * 34, 2, 35);
        for (let a = 0; a < 4; a++) {
          for (let b = 0; b < 17; b++) {
            const v = random();
            if (v <= 0.59 || x >= layer.width) continue;
            ctx.fillStyle = v > 0.87 ? '#ffba82' : '#fa93bc77';
            ctx.fillRect(x + 4 + a * 10, y + b * 12 + 7, 5, 4);
          }
        }
      }
      return layer;
    });
    cache.set('skyline', layers);
    return layers;
  }

  function city(c, time) {
    paintRect(c, 0, 0, 960, 480, gradient(c, 0, 0, 0, 480, '#10114b', '#863c9e', '#ff8576', '#ffb347'));
    disk(c, 690 - time * 3, 179, 76, '#ffdfa8');
    skyline().forEach((layer, j) => c.drawImage(layer, -time * (7 + j * 12), 0));
    paintRect(c, 0, 398, 960, 90, '#100f27');
    for (let i = 0; i < 6; i++) {
      const x = 960 - time * 192 + i * 303;
      paintRect(c, x, 305, 299, 88, '#fec587', 11);
      paintRect(c, x, 363, 299, 14, '#cd384e');
      for (let j = 0; j < 7; j++) paintRect(c, x + 10 + j * 41, 320, 31, 28, '#392547', 4);
      paintRect(c, x + 90, 311, 38, 79, '#552441', 3);
      paintRect(c, x + 92, 313, 34, 74, '#ea876d', 3);
    }
    for (let i = 0; i < 12; i++) {
      let x = i * 178 - ((time * 189) % 178);
      paintRect(c, x, 0, 8, 480, '#141329');
      paintRect(c, x - 28, 99, 90, 6, '#141329');
    }
    paintRect(c, 0, 112, 960, 4, '#17142a');
    paintRect(c, 0, 134, 960, 2, '#17142a');
  }
  // Four shots from the same rail journey. Reuse the full resolution drawing
  // functions for the source browser, filmstrips and frame-accurate viewer.
  function footage(c, frame) {
    const i = Math.floor(frame / 72),
      t = (frame % 72) / 24;
    if (i === 0) return city(c, t + 0.25);
    const r = seed(87);
    c.save();
    if (i === 1) {
      paintRect(c, 0, 0, 960, 480, gradient(c, 0, 0, 0, 480, '#194379', '#87b2cc', '#ffc193', '#fa8565'));
      disk(c, 702, 207, 63, '#ffe8c5');
      c.translate(-t * 13, 0);
      path(c, 'M0 323 Q260 280 447 94 L486 94 Q620 227 990 312 L1020 480 H0Z', '#545981');
      path(c, 'M371 163 L447 94 H486 L565 160 L493 124 L513 161 L466 119 L430 154 L440 128Z', '#ffe0ce');
      for (let k = 0; k < 3; k++) {
        c.translate(-t * 16, 0);
        c.beginPath();
        c.moveTo(0, 480);
        for (let x = 0; x < 1280; x += 5)
          c.lineTo(x, 266 + k * 49 + 25 * sin(x / 147 + 2 * k) + 14 * sin(x / 68) + r() * 8);
        c.lineTo(1280, 480);
        c.fillStyle = ['#925d7b', '#513f65', '#26253e'][k];
        c.fill();
      }
      c.restore();
      c.save();
      for (let i = 0; i < 7; i++) {
        const x = i * 204 - ((t * 370) % 204);
        paintRect(c, x, 0, 8, 480, '#201c34');
        paintRect(c, x - 32, 76, 73, 5, '#201c34');
      }
      paintRect(c, 0, 89, 960, 3, '#201c34');
      paintRect(c, 0, 402, 960, 10, '#12142a');
    } else if (i === 2) {
      paintRect(c, 0, 0, 960, 480, gradient(c, 0, 0, 0, 480, '#111138', '#8d4385', '#ef6467'));
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < 19; k++) {
          const x = k * 64 - t * (23 + 18 * j),
            y = 45 + r() * 140 + 95 * j;
          paintRect(c, x, y, 65, 480, j ? '#10112c' : '#342354');
          for (let n = 0; n < 18; n++)
            paintRect(
              c,
              x + 7 + (n % 3) * 18,
              y + 11 + Math.floor(n / 3) * 21,
              12,
              10,
              r() > 0.6 ? '#ffb28e' : '#5d497f'
            );
        }
      paintRect(c, 0, 338, 960, 142, '#151023');
      for (let k = 0; k < 30; k++) {
        const x = k * 40 - ((t * 154) % 40),
          neon = ['#ff4876', '#04dadc', '#ffa45b'][k % 3];
        paintRect(c, x, 271, 32, 42, neon);
        paintRect(c, x, 317, 32, 27, '#482f4a');
        c.globalAlpha = 0.32;
        paintRect(c, x, 351, 32, 126, gradient(c, 0, 351, 0, 477, neon, '#08081c'));
        c.globalAlpha = 1;
      }
      const x = 660 - t * 124;
      paintRect(c, x - 8, 0, 16, 480, '#0e0e1e');
      paintRect(c, x - 47, 100, 94, 222, '#080818', 39);
      for (let k = 0; k < 3; k++) {
        c.shadowColor = '#ff2849';
        c.shadowBlur = k === 0 ? 28 : 0;
        disk(c, x, 145 + 65 * k, 27, k === 0 ? '#ff3851' : '#211a30');
      }
    } else {
      paintRect(c, 0, 0, 960, 480, gradient(c, 0, 0, 0, 480, '#090c2c', '#263078', '#ba6294'));
      for (let n = 0; n < 170; n++) disk(c, r() * 960, r() * 280, r() * 1.6, '#fcf4d6');
      disk(c, 689, 131, 53, '#fff2d7');
      c.drawImage(skyline()[2], -27 - t * 8, -84);
      paintRect(c, 0, 283, 960, 197, '#111127');
      for (let k = 0; k < 9; k++) {
        const x = k * 167 - 410 + t * 106;
        paintRect(c, x, 265, 162, 64, '#adb4da', 7);
        paintRect(c, x, 308, 162, 8, '#6536a3');
        for (let i = 0; i < 7; i++) paintRect(c, x + 7 + i * 22, 277, 15, 21, '#ffdcaa', 2);
      }
      paintRect(c, 0, 360, 960, 5, '#f4ae60');
      path(c, 'M0 0H960V30L0 86Z', '#08091a');
      for (let k = 0; k < 4; k++) {
        const x = k * 335 - 40;
        paintRect(c, x, 0, 23, 480, '#070818');
        paintRect(c, x + 38, 80 - k * 13, 192, 8, '#fff2c4');
      }
    }
    c.restore();
  }

  // A repeating bed of original train and track noise. Its envelope also
  // drives the waveform displayed in the connected audio clip.
  function railLevel(t) {
    const phase = (t * 2) % 1;
    return (
      0.14 +
      0.09 * (1 + sin((t * tau) / 6)) +
      0.65 * Math.exp(-phase * 14) +
      0.43 * Math.exp(-Math.abs(phase - 0.24) * 25)
    );
  }
  function film() {
    const fps = 24,
      total = 288;
    const names = ['Skyline', 'Fuji line', 'Signal lights', 'Platform'];
    const initial = () => ({ Exposure: 0, Contrast: 100, Saturation: 100, Scale: 100, X: 0, Y: 0 });
    const s = (sessions.fcp ??= {
      frame: 39,
      grades: names.map(initial),
      title: 'Last Train',
      titles: true,
      audio: false,
      markers: []
    });
    const wrap = box(viewer, 'fc'),
      upper = box(wrap, 'fc-top');
    const browser = box(upper, 'fc-browser'),
      monitor = box(upper, 'fc-monitor'),
      inspect = box(upper, 'fc-inspect');
    const timeline = box(wrap, 'fc-timeline');
    const pad = (n) => String(n).padStart(2, '0');
    const timecode = (n) => '00:00:' + pad(Math.floor(n / fps)) + ':' + pad(n % fps);
    const shot = () => Math.floor(s.frame / 72);
    const iconButton = (p, label, fn, icon, text = '', cls = '') => {
      const b = button(p, label, fn, icon, text, cls);
      b.title = label;
      return b;
    };
    const toggles = [];
    for (const [area, name, key] of [
      [browser, 'Browser', 'left'],
      [timeline, 'Timeline', 'timeline'],
      [inspect, 'Inspector', 'right']
    ]) {
      const toggle = iconButton(
        controls,
        name,
        () => {
          if (!area.hidden) {
            if (area === inspect && wrap.classList.contains('narrow')) browser.hidden = false;
            area.hidden = true;
          } else {
            area.hidden = false;
            if (wrap.classList.contains('narrow') && area !== timeline)
              (area === browser ? inspect : browser).hidden = true;
          }
          refresh();
        },
        key
      );
      toggles.push([area, toggle]);
    }
    function refresh() {
      for (const [area, b] of toggles) press(b, !area.hidden);
    }
    let narrow;
    function arrange() {
      const small = viewer.clientWidth < 690;
      if (small === narrow) return;
      narrow = small;
      wrap.classList.toggle('narrow', small);
      inspect.hidden = small;
      refresh();
    }
    arrange();
    const observer = new ResizeObserver(arrange);
    observer.observe(viewer);
    const head = box(browser, 'fc-head');
    head.innerHTML = ico('layers');
    head.append(el('b', '', 'Tokyo'), el('span', 'fc-muted', '4 clips'));
    const shelf = box(browser, 'fc-shelf');
    const thumbs = names.map((name, i) => {
      const b = iconButton(shelf, 'Jump to clip ' + (i + 1), () => seek(i * 72), '', '', 'fc-source');
      b.title = name + ' • 3s';
      const thumb = surface(320, 160),
        tc = thumb.getContext('2d');
      tc.scale(1 / 3, 1 / 3);
      footage(tc, i * 72 + 35);
      b.append(thumb, el('span', '', name), el('small', '', '00:03:00'));
      return b;
    });
    const meta = box(browser, 'fc-meta');
    const viewerHead = box(monitor, 'fc-head');
    viewerHead.append(el('span', '', '24p'), el('b', '', 'Last Train'), el('span', '', 'Fit'));
    const screen = box(monitor, 'fc-picture'),
      canvas = surface(960, 480),
      ctx = canvas.getContext('2d');
    canvas.setAttribute('aria-label', 'Last Train video preview');
    screen.append(canvas);
    const transport = box(monitor, 'fc-transport');
    iconButton(transport, 'Previous frame', () => seek(s.frame - 1), 'backFrame');
    const play = iconButton(transport, 'Play', toggle, 'play');
    iconButton(transport, 'Next frame', () => seek(s.frame + 1), 'nextFrame');
    const clock = box(transport, 'fc-clock');
    const cinema = iconButton(
      transport,
      'Expand viewer',
      () => focusViewer(!wrap.classList.contains('cinema')),
      'fit'
    );
    function focusViewer(on) {
      wrap.classList.toggle('cinema', on);
      cinema.title = on ? 'Restore workspace' : 'Expand viewer';
      cinema.setAttribute('aria-label', cinema.title);
      press(cinema, on);
      for (const [, b] of toggles) b.disabled = on;
    }
    esc = () => {
      if (!wrap.classList.contains('cinema')) return false;
      focusViewer(false);
      return true;
    };
    const inspectorHead = box(inspect, 'fc-head'),
      clipName = el('b');
    inspectorHead.innerHTML = ico('film');
    inspectorHead.append(clipName);
    const settings = box(inspect, 'fc-settings'),
      fields = {};
    for (const [group, props] of [
      [
        'Color',
        [
          ['Exposure', -100, 100],
          ['Contrast', 0, 200],
          ['Saturation', 0, 200]
        ]
      ],
      [
        'Transform',
        [
          ['Scale', 100, 210],
          ['X', -240, 240],
          ['Y', -120, 120]
        ]
      ]
    ]) {
      const caption = box(settings, 'fc-group', group);
      iconButton(
        caption,
        'Reset ' + group.toLowerCase(),
        () => {
          for (const [key] of props) s.grades[shot()][key] = initial()[key];
          sync();
          paint();
        },
        'undo'
      );
      for (const [key, min, max] of props) {
        const row = box(settings, 'fc-prop');
        box(row, '', key);
        const value = field(
          row,
          key,
          0,
          (v) => {
            s.grades[shot()][key] = +v;
            sync();
            paint();
          },
          'range',
          min,
          max
        );
        const out = el('output');
        row.append(out);
        fields[key] = [value, out];
      }
    }

    // Expanded workspace exposes the connected title as an editable layer.
    const editor = box(inspect, 'fc-title-editor');
    const titleInput = field(editor, 'Edit opening title', s.title, (value) => {
      s.title = value;
      sync();
      paint();
    });
    titleInput.maxLength = 28;
    editor.prepend(el('b', '', 'Opening title'));
    titleInput.onfocus = () => {
      if (shot() !== 0) seek(39);
    };
    const toolbar = box(timeline, 'fc-tools');
    const mark = iconButton(toolbar, 'Add marker', marker, 'bookmark');
    const prev = iconButton(
      toolbar,
      'Previous edit',
      () => seek(Math.floor((s.frame - 1) / 72) * 72),
      'backFrame'
    );
    const next = iconButton(toolbar, 'Next edit', () => seek((shot() + 1) * 72), 'nextFrame');
    toolbar.append(el('b', '', 'Last Train'), el('span', 'fc-muted', '12:00'));
    const audio = iconButton(toolbar, 'Enable train ambience', toggleAudio, 'muted');
    const titleTrack = iconButton(
      toolbar,
      'Toggle title track',
      () => {
        s.titles = !s.titles;
        sync();
        paint();
      },
      'type'
    );
    const tracks = box(timeline, 'fc-tracks');
    const ruler = box(tracks, 'fc-ruler');
    for (let i = 0; i < 12; i++) box(ruler, '', pad(i) + ':00');
    const slider = field(ruler, 'Scrub timeline', s.frame, (v) => seek(+v), 'range', 0, total - 1);
    const titles = box(tracks, 'fc-titles');
    const story = box(tracks, 'fc-story');
    const cells = names.map((name, i) => {
      const cell = box(story, 'fc-shot');
      const strip = surface(640, 80),
        c = strip.getContext('2d');
      c.scale(1 / 6, 1 / 6);
      for (let n = 0; n < 4; n++) {
        footage(c, i * 72 + n * 18);
        c.translate(960, 0);
      }
      cell.append(strip, el('span', '', name));
      return cell;
    });
    const wave = box(tracks, 'fc-wave'),
      peaks = surface(1800, 66),
      wc = peaks.getContext('2d'),
      r = seed(64);
    for (let x = 0; x < 1800; x += 2) {
      const a = (0.35 + r() * 0.65) * railLevel(x / 150) * 35;
      paintRect(wc, x, 33 - a, 1.8, a * 2, '#76e4ac');
    }
    wave.append(peaks, el('span', '', 'Rail ambience'));
    const marks = box(tracks, 'fc-marks'),
      cursor = box(tracks, 'fc-cursor');
    function marker() {
      const i = s.markers.indexOf(s.frame);
      if (i < 0) s.markers.push(s.frame);
      else s.markers.splice(i, 1);
      renderMarkers();
    }
    function renderMarkers() {
      marks.replaceChildren();
      for (const frame of s.markers) {
        const b = iconButton(marks, 'Go to ' + timecode(frame), () => seek(frame), '', '', 'fc-marker');
        b.style.left = (frame / total) * 100 + '%';
      }
      updateMarker();
    }
    function updateMarker() {
      const on = s.markers.includes(s.frame);
      if (on === mark.hasAttribute('data-marked')) return;
      mark.toggleAttribute('data-marked', on);
      mark.title = on ? 'Remove marker' : 'Add marker';
      mark.setAttribute('aria-label', mark.title);
      press(mark, on);
    }
    function drag(e) {
      const rect = tracks.getBoundingClientRect();
      seek(Math.floor(((e.clientX - rect.x) / rect.width) * total));
    }
    tracks.onpointerdown = (e) => {
      if (e.button !== 0 || e.target.closest('button,input')) return;
      tracks.setPointerCapture(e.pointerId);
      drag(e);
    };
    tracks.onpointermove = (e) => {
      if (tracks.hasPointerCapture(e.pointerId)) drag(e);
    };
    let context, source, buffer;
    function silence() {
      if (source) {
        source.stop();
        source.disconnect();
        source = null;
      }
    }
    function sound() {
      silence();
      if (!id || !s.audio || rate < 0) return;
      try {
        context ??= new AudioContext();
        if (!buffer) {
          const rate = 22050,
            random = seed(211);
          buffer = context.createBuffer(1, rate * 12, rate);
          const samples = buffer.getChannelData(0);
          let low = 0;
          for (let i = 0; i < samples.length; i++) {
            low = low * 0.95 + (random() - 0.5) * 0.05;
            samples[i] = low * railLevel(i / rate) * 1.7;
          }
        }
        source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(context.destination);
        source.start(0, s.frame / fps);
        context.resume().catch(() => {
          silence();
          s.audio = false;
          sync();
        });
      } catch {
        source = null;
        s.audio = false;
        sync();
      }
    }
    function toggleAudio() {
      s.audio = !s.audio;
      sound();
      sync();
    }
    function sync() {
      const i = shot();
      clipName.textContent = names[i];
      titles.textContent = 'T   ' + s.title;
      meta.textContent = pad(i + 1) + ' / 04   •   3s';
      titleInput.disabled = !s.titles;
      cells.forEach((cell, j) => {
        cell.classList.toggle('chosen', j === i);
        press(thumbs[j], j === i);
      });
      for (const [key, [input, out]] of Object.entries(fields)) {
        const v = s.grades[i][key];
        input.value = v;
        out.textContent = v + (['Scale', 'Contrast', 'Saturation'].includes(key) ? '%' : '');
      }
      press(titleTrack, s.titles);
      titles.classList.toggle('off', !s.titles);
      press(audio, s.audio);
      wave.classList.toggle('off', !s.audio);
      audio.title = s.audio ? 'Mute train ambience' : 'Enable train ambience';
      audio.setAttribute('aria-label', audio.title);
      audio.innerHTML = ico(s.audio ? 'volume' : 'muted');
    }
    let painted = -1,
      lastGrade = '';
    function paint() {
      const i = shot(),
        g = s.grades[i];
      if (i !== painted) {
        sync();
        painted = i;
      }
      ctx.save();
      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, 960, 480);
      ctx.translate(480 + g.X, 240 + g.Y);
      ctx.scale(g.Scale / 100, g.Scale / 100);
      ctx.translate(-480, -240);
      footage(ctx, s.frame);
      ctx.restore();
      const grade =
        'brightness(' +
        Math.pow(2, g.Exposure / 100) +
        ') contrast(' +
        g.Contrast +
        '%) saturate(' +
        g.Saturation +
        '%)';
      if (lastGrade !== grade) {
        canvas.style.filter = grade;
        lastGrade = grade;
      }
      if (s.titles && i === 0) {
        ctx.globalAlpha = clamp((72 - s.frame) / 12, 0, 1);
        ctx.letterSpacing = '7px';
        words(ctx, s.title.toUpperCase(), 58, 225, 65, '#fffdf1', 700, 'Helvetica Neue, Arial', 844);
        ctx.letterSpacing = '0px';
        words(ctx, 'TOKYO    /    23:54', 63, 265, 19, '#fff', 600);
        ctx.globalAlpha = 1;
      }
      clock.textContent = timecode(s.frame);
      slider.value = s.frame;
      slider.setAttribute('aria-valuetext', clock.textContent);
      cursor.style.transform = 'translateX(' + (s.frame / total) * 100 + 'cqw)';
      prev.disabled = s.frame === 0;
      next.disabled = i === 3;
      updateMarker();
    }
    let id = 0,
      start = 0,
      origin = 0,
      rate = 1;
    function seek(n) {
      stop();
      s.frame = clamp(n, 0, total - 1);
      paint();
    }
    function tick(now) {
      const delta = Math.floor((Math.max(0, now - start) * fps) / 1000);
      const f = (origin + ((rate * delta) % total) + total) % total;
      if (f !== s.frame) {
        s.frame = f;
        paint();
      }
      id = requestAnimationFrame(tick);
    }
    function stop() {
      if (!id) return;
      cancelAnimationFrame(id);
      id = 0;
      silence();
      play.innerHTML = ico('play');
      play.setAttribute('aria-label', 'Play');
      play.title = 'Play';
    }
    function toggle() {
      if (id) stop();
      else run(1);
    }
    function run(direction) {
      stop();
      rate = direction;
      origin = s.frame;
      start = performance.now();
      id = requestAnimationFrame(tick);
      play.innerHTML = ico('pause');
      play.setAttribute('aria-label', 'Pause');
      play.title = 'Pause';
      sound();
    }
    function keydown(e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input,textarea,select')) return;
      if (e.key === ' ' && e.target.closest('button:focus-visible')) return;
      const action = {
        ' ': toggle,
        ArrowLeft: () => seek(s.frame - 1),
        ArrowRight: () => seek(s.frame + 1),
        m: marker,
        k: stop,
        l: () => run(1),
        j: () => run(-1)
      }[e.key];
      if (typeof action === 'function') {
        e.preventDefault();
        if (!e.repeat || e.key.startsWith('Arrow')) action();
      }
    }
    function visibility() {
      if (document.hidden) stop();
    }
    panel.addEventListener('keydown', keydown);
    document.addEventListener('visibilitychange', visibility);
    wrap.tabIndex = -1;
    wrap.onpointerdown = (e) => {
      if (!e.target.closest('button,input')) wrap.focus({ preventScroll: true });
    };
    renderMarkers();
    paint();
    wrap.focus({ preventScroll: true });
    cleanup = () => {
      stop();
      observer.disconnect();
      panel.removeEventListener('keydown', keydown);
      document.removeEventListener('visibilitychange', visibility);
      if (context) context.close().catch(() => {});
    };
  }
  function repo() {
    const wrap = box(viewer, 'col'),
      top = box(wrap, 'bar');
    top.innerHTML = ico('branch');
    top.append(el('b', '', 'northstar  /  tide'), el('span', 'mutedx', 'main'));
    const tab = box(top, 'row'),
      body = box(wrap, 'split responsive');
    const files = {
      'README.md': [
        'Tide',
        'A tiny tool for planning beach walks.',
        'Pass a time and a harbour to find the next low tide.',
        'tide next -p dover',
        'Times are shown in the local time zone.'
      ],
      'index.ts': [
        'import {nextLow} from "./tides"',
        '',
        'const port = args.port',
        'const result = nextLow(port, Date.now())',
        'console.log(result.localTime)'
      ],
      'tides.ts': [
        'export function nextLow(port, now) {',
        '  return forecasts[port].find(event =>',
        '    event.type === "low" && event.time > now',
        '  )',
        '}'
      ],
      LICENSE: ['MIT License', '', 'Copyright 2027 Northstar']
    };
    const diffs = {
      'Show local time': ['- console.log(result.time)', '+ console.log(result.localTime)'],
      'Filter by port': ['- return forecasts.find(event =>', '+ return forecasts[port].find(event =>'],
      'Document usage': ['+ tide next -p dover']
    };
    tabs(tab, ['Code', 'Commits'], 'Code', (tab) => {
      body.replaceChildren();
      const nav = box(body, 'panelnav'),
        main = box(body, 'sc pad');
      const data = tab === 'Code' ? files : diffs;
      nav.append(el('b', '', tab === 'Code' ? 'Files' : 'Recent commits'));
      tabs(nav, Object.keys(data), Object.keys(data)[0], (file) => {
        main.replaceChildren();
        main.append(el('b', 'lineitem', file));
        data[file].forEach((line, i) => {
          const para = box(main, file === 'README.md' ? (i === 0 ? 'title' : 'lineitem') : 'mono', line);
          para.style.whiteSpace = 'pre-wrap';
          para.style.padding = '6px';
          if (tab === 'Commits') para.style.background = line[0] === '+' ? '#2da44e30' : '#f8514930';
        });
      });
    });
  }
  function codeApp(key) {
    const newline = String.fromCharCode(10);
    const defaults = {
      html: [
        '<article>',
        '  <small>FIELD NOTES   /   06</small>',
        '  <h1>Still life.</h1>',
        '  <p>A morning at the studio.</p>',
        '</article>'
      ],
      css: [
        '.prism {',
        '  background: linear-gradient(',
        '    135deg,',
        '#fff09b,',
        '#ff6957,',
        '#9828ef',
        '  );',
        '  border-radius: 38%;',
        '}'
      ],
      js: [
        'const options = {',
        '  count: 135,',
        '  speed: 2,',
        '  twist: 6,',
        '  color: "#57edff"',
        '};',
        '',
        'drawSpiral(options);'
      ]
    };
    const original = defaults[key].join(newline),
      s = (sessions[key] ??= { value: original }),
      wrap = box(viewer, 'col');
    const top = box(wrap, 'bar');
    top.append(el('b', '', symbols[key]));
    btn(top, 'Reset', () => {
      area.value = s.value = original;
      render();
    });
    const split = box(wrap, 'split'),
      src = box(split, 'src'),
      nums = box(src, 'nums'),
      area = el('textarea', 'texteditor');
    area.spellcheck = false;
    area.value = s.value;
    area.setAttribute('aria-label', 'Edit ' + symbols[key]);
    src.append(area);
    const live = box(split, 'col'),
      h = box(live, 'bar', 'Preview'),
      prev = box(live, 'desk');
    prev.style.position = 'relative';
    const status = box(wrap, 'bar');
    status.style.cssText = 'background:#12649b;color:white;min-height:22px;padding:3px 11px';
    let frame = 0,
      run = false,
      t = 0,
      last = 0,
      canvas = surface(640, 480);
    const c = canvas.getContext('2d');
    let spin = 2,
      count = 135,
      twist = 6,
      color = '#57edff';
    function plot() {
      paintRect(c, 0, 0, 640, 480, '#0b1020');
      for (let i = 0; i < count; i++) {
        const f = i / count,
          angle = f * twist * tau + t,
          x = 320 + cos(angle) * f * 207,
          y = 240 + sin(angle) * f * 207;
        disk(c, x, y, 5 * f + 2, color);
        disk(c, x, y, 13 * f + 5, color + '28');
      }
    }
    function loop(now) {
      t += Math.min(60, now - last) * spin * 0.001;
      last = now;
      plot();
      frame = requestAnimationFrame(loop);
    }
    if (key === 'js') {
      h.style.justifyContent = 'space-between';
      const toggle = btn(h, 'Run', () => {
        run = !run;
        toggle.textContent = run ? 'Pause' : 'Run';
        toggle.setAttribute('aria-label', toggle.textContent);
        if (run) {
          last = performance.now();
          frame = requestAnimationFrame(loop);
        } else cancelAnimationFrame(frame);
      });
      cleanup = () => cancelAnimationFrame(frame);
    }
    function render() {
      const v = (s.value = area.value),
        lines = v.split(newline).length;
      nums.textContent = Array.from({ length: lines }, (_, i) => i + 1).join(newline);
      status.textContent =
        key.toUpperCase() +
        '      •      ' +
        lines +
        ' lines      •      ' +
        { html: 'Article text', css: 'Gradient and radius', js: 'Spiral parameters' }[key];
      prev.replaceChildren();
      if (key === 'html') {
        prev.style.cssText =
          'position:relative;background:#f5ecd7;color:#392118;padding:18px;justify-content:start';
        const paper = box(prev, 'fill'),
          read = (k) => v.split('<' + k + '>')[1]?.split('</' + k + '>')[0] || '';
        box(paper, '', read('small')).style.letterSpacing = '2px';
        box(paper, '', read('h1')).style.cssText =
          'font:italic clamp(27px,6cqw,69px)/1.15 Georgia;letter-spacing:-.06em';
        box(paper, '', read('p')).style.font = '15px Georgia';
        const a = surface(520, 170),
          b = a.getContext('2d');
        a.style.cssText = 'width:100%;margin-top:12px';
        paper.append(a);
        paintRect(b, 0, 0, 520, 170, '#e6c092');
        disk(b, 350, 80, 77, '#ed5d23');
        paintRect(b, 76, 45, 140, 151, '#093b31', 62);
        paintRect(b, 21, 128, 290, 80, '#c73d19');
        disk(b, 232, 150, 63, '#efe6cc');
      } else if (key === 'css') {
        const cols = v.match(/#[a-f0-9]{6}/gi) || ['#ff6644', '#8822dd'];
        const angle = +(v.match(/(-?\d+)deg/)?.[1] || 0),
          rad = clamp(+(v.match(/(\d+)%/)?.[1] || 0), 0, 50);
        const gradient = 'linear-gradient(' + angle + 'deg,' + cols.join(',') + ')';
        for (let i = 0; i < 8; i++) {
          const p = box(prev);
          p.style.cssText =
            'position:absolute;width:min(53%,27cqw);aspect-ratio:1;box-shadow:0 3px 14px #10001c46;border-radius:' +
            rad +
            '%;transform:rotate(' +
            i * 13 +
            'deg) translateX(' +
            (i * 5 - 18) +
            '%);background:' +
            gradient;
        }
      } else {
        prev.append(canvas);
        count = clamp(+(v.match(/count:\s*(\d+)/)?.[1] || 135), 1, 650);
        twist = +(v.match(/twist:\s*(\d+)/)?.[1] || 6);
        spin = +(v.match(/speed:\s*(-?[\d.]+)/)?.[1] || 2) || 0;
        color = v.match(/#[a-f0-9]{6}/i)?.[0] || '#57edff';
        plot();
      }
    }
    area.oninput = render;
    area.onscroll = () => (nums.style.transform = 'translateY(-' + area.scrollTop + 'px)');
    render();
  }
  function timerApp() {
    const main = box(viewer, 'split responsive'),
      nav = box(main, 'panelnav');
    nav.append(el('b', '', 'Interval settings'));
    const s = (sessions.timer ??= { Work: 45, Rest: 15, stage: 'Work', left: 45 }),
      stage = box(main, 'desk');
    stage.style.background = 'linear-gradient(145deg,#5466ab,#212538)';
    const phone = box(stage, 'phone');
    box(phone).style.cssText = 'width:61px;height:13px;background:black;border-radius:18px';
    const label = box(phone),
      dial = box(phone, 'dial'),
      value = el('span'),
      start = btn(phone, 'Start', toggle, 'primary');
    dial.append(value);
    const row = box(phone, 'row');
    btn(row, 'Reset', () => {
      stop();
      s.stage = 'Work';
      s.left = s.Work;
      paint();
    });
    btn(row, 'Skip', () => {
      next();
      paint();
    });
    let id = 0,
      end;
    function paint() {
      label.textContent = s.stage + ' interval';
      value.textContent = '00:' + String(Math.ceil(s.left)).padStart(2, '0');
      dial.style.background =
        'conic-gradient(' +
        (s.stage === 'Work' ? '#aaf698' : '#a4c9ff') +
        ' ' +
        (s.left / s[s.stage]) * 100 +
        '%,#393e53 0)';
      start.textContent = id ? 'Pause' : 'Start';
      start.setAttribute('aria-label', start.textContent);
    }
    function next() {
      s.stage = s.stage === 'Work' ? 'Rest' : 'Work';
      s.left = s[s.stage];
      end = performance.now() + s.left * 1000;
    }
    function stop() {
      clearInterval(id);
      id = 0;
      paint();
    }
    function toggle() {
      if (id) return stop();
      end = performance.now() + s.left * 1000;
      id = setInterval(() => {
        s.left = (end - performance.now()) / 1000;
        if (s.left <= 0) next();
        paint();
      }, 100);
      paint();
    }
    for (const k of ['Work', 'Rest']) {
      const section = box(nav, 'fill');
      section.style.minWidth = '104px';
      range(section, k, s[k], 5, 59, (n) => {
        stop();
        s[k] = n;
        if (k === s.stage) s.left = n;
        paint();
      });
    }
    cleanup = stop;
    paint();
  }
  function excelApp() {
    const wrap = box(viewer, 'col'),
      top = box(wrap, 'bar');
    top.style.cssText = 'background:#176542;color:white';
    const sheet = box(wrap, 'sc'),
      foot = box(wrap, 'bar');
    const rows = (sessions.excel ??= [
      ['Espresso', 147, 3.5],
      ['Cortado', 57, 4.25],
      ['Cold brew', 83, 5],
      ['Flat white', 108, 4.75],
      ['Mocha', 39, 5.5]
    ]);
    const formula = el('span', 'mono');
    top.append(el('b', '', 'Roastery   /   Sales'), formula);
    function render() {
      sheet.replaceChildren();
      foot.replaceChildren();
      const table = el('table', 'sheet');
      sheet.append(table);
      function cells(values, head = true) {
        const tr = table.insertRow();
        return values.map((v) => {
          const td = el(head ? 'th' : 'td', '', v);
          tr.append(td);
          return td;
        });
      }
      cells(['', 'A', 'B', 'C', 'D']);
      const headers = cells(['1', 'Drink', 'Sold', 'Price', 'Revenue']);
      headers.forEach((td) => (td.style.cssText = 'background:#176542;color:white'));
      const amounts = [];
      rows.forEach((item, i) => {
        const row = cells([i + 2, '', '', '', ''], false);
        amounts.push(row[4]);
        item.forEach((v, j) => {
          const n = field(
            row[j + 1],
            ['Drink', 'Sold', 'Price'][j] + ' ' + (i + 2),
            v,
            (a) => {
              item[j] = j ? clamp(+a, 0, 99999) : a;
              calc();
            },
            j ? 'number' : 'text',
            0,
            99999
          );
          if (j) n.step = j === 1 ? 1 : 0.01;
          n.onfocus = () => (formula.textContent = 'D' + (i + 2) + '   ƒx   =B' + (i + 2) + '*C' + (i + 2));
          n.onchange = () => {
            n.value = item[j];
            calc();
          };
        });
      });
      const sum = cells([rows.length + 2, 'Total', '', '', ''], false);
      sum.forEach((td) => (td.style.cssText = 'font-weight:650;background:#25895622'));
      formula.textContent = 'ƒx   =SUM(D2:D' + (rows.length + 1) + ')';
      function calc() {
        let total = 0,
          units = 0;
        rows.forEach((r, i) => {
          units += +r[1];
          const money = r[1] * r[2];
          total += money;
          amounts[i].textContent = '$' + money.toFixed(2);
        });
        sum[2].textContent = units;
        sum[4].textContent = '$' + total.toFixed(2);
      }
      calc();
      foot.append(el('b', '', 'Daily sales'));
      btn(foot, 'Add row', () => {
        rows.push(['New drink', 0, 0]);
        render();
        sheet.scrollTop = sheet.scrollHeight;
      });
      if (rows.length > 1)
        btn(foot, 'Remove last row', () => {
          rows.pop();
          render();
        });
    }
    render();
  }
  function analytics() {
    const wrap = box(viewer, 'col'),
      top = box(wrap, 'bar');
    top.append(el('b', '', 'Analytics    /    Fern Books'), el('span', 'mutedx', 'Demo property'));
    const body = box(wrap, 'sc pad');
    box(body, 'title', 'Reports snapshot');
    const card = box(body, 'frame'),
      row = box(card, 'row spread'),
      nav = box(row, 'row');
    const chart = box(card),
      bottom = box(body, 'gridtwo');
    bottom.style.marginTop = '12px';
    let days = 14,
      metric = 'Users';
    const seq = {
      Users: [571, 752, 684, 608, 792, 1012, 980, 842, 794, 968, 1124, 946, 1176, 1290],
      Orders: [16, 19, 23, 17, 26, 23, 17, 25, 31, 27, 22, 34, 38, 31],
      Views: [1430, 1660, 1347, 1945, 1890, 2011, 1843, 2601, 1909, 2456, 2510, 2260, 2302, 3265]
    };
    const period = el('select');
    period.setAttribute('aria-label', 'Date range');
    period.style.width = '110px';
    for (const k of [14, 7]) {
      const opt = el('option', '', 'Last ' + k + ' days');
      opt.value = k;
      period.append(opt);
    }
    row.append(period);
    period.onchange = () => {
      days = +period.value;
      render();
    };
    function render() {
      chart.replaceChildren();
      bottom.replaceChildren();
      const values = seq[metric].slice(-days),
        max = Math.max(...values) * 1.14;
      const n = surface(1050, 210),
        c = n.getContext('2d');
      n.style.cssText = 'width:100%;height:clamp(100px,17cqw,155px);display:block';
      const read = box(chart, 'row');
      chart.append(n);
      function paint(i) {
        read.textContent =
          metric + '   /   Jan ' + (15 - days + i) + '     •     ' + values[i].toLocaleString('en-US');
        c.clearRect(0, 0, 1050, 210);
        for (let a = 1; a < 5; a++) paintRect(c, 0, a * 42, 1050, 1, '#8885');
        const step = 1020 / (days - 1);
        c.beginPath();
        values.forEach((v, j) => c.lineTo(15 + step * j, 195 - (v / max) * 190));
        c.strokeStyle = '#4385fa';
        c.lineWidth = 4;
        c.stroke();
        c.lineTo(1035, 195);
        c.lineTo(15, 195);
        c.fillStyle = gradient(c, 0, 0, 0, 195, '#4385fa55', '#4385fa03');
        c.fill();
        disk(c, 15 + i * step, 195 - (values[i] / max) * 190, 8, '#4385fa');
      }
      paint(days - 1);
      n.onpointermove = (e) =>
        paint(clamp(Math.round(((days - 1) * e.offsetX) / n.clientWidth), 0, days - 1));
      const date = box(chart, 'row spread');
      date.append(el('span', 'dim', 'Jan ' + (15 - days)), el('span', 'dim', 'Jan 14'));
      for (const group of [
        ['Channels', 'Search', 'Direct', 'Referral'],
        ['Devices', 'Mobile', 'Desktop', 'Tablet']
      ]) {
        const panel = box(bottom, 'frame');
        panel.append(el('b', '', group[0]));
        group.slice(1).forEach((key, i) => {
          let v =
            (group[0] === 'Devices' ? [61, 34, 5] : [48, 37, 15])[i] + (days === 7 ? [4, -3, -1][i] : 0);
          const line = box(panel, 'row spread', key);
          line.append(el('span', '', v + '%'));
          box(panel).style.cssText = 'height:3px;background:#4285fa;width:' + v + '%';
        });
      }
    }
    tabs(nav, Object.keys(seq), metric, (k) => {
      metric = k;
      render();
    });
  }
  function ads() {
    const wrap = box(viewer, 'col'),
      head = box(wrap, 'bar');
    head.append(el('b', '', 'Google Ads   /   Search'), el('span', 'dim', 'Draft'));
    const main = box(wrap, 'sc pad');
    box(main, 'title', 'Responsive search ad');
    const both = box(main, 'gridtwo');
    const data = (sessions.ads ??= [
      'Same-day bike repairs',
      'Spoke Workshop',
      'Book a tune-up online. Bring your bike to our neighborhood workshop.'
    ]);
    const form = box(both),
      preview = box(both, 'frame');
    box(preview, 'row', 'Sponsored');
    box(preview, 'mutedx', 'spoke.example  ›  repairs');
    const h = box(preview),
      p = box(preview);
    h.style.cssText =
      'color:light-dark(#1a0dab,#91b7fe);font-size:19px;line-height:1.3;margin:8px 0;overflow-wrap:anywhere';
    p.style.cssText = 'font-size:13px;line-height:1.55;overflow-wrap:anywhere';
    function render() {
      h.textContent = data.slice(0, 2).filter(Boolean).join('  |  ');
      p.textContent = data[2];
    }
    data.forEach((text, i) => {
      const key = ['Headline 1', 'Headline 2', 'Description'][i],
        max = i === 2 ? 90 : 30;
      const r = box(form, 'row spread', key),
        count = el('span', 'dim', text.length + '/' + max);
      r.append(count);
      const n = el(i === 2 ? 'textarea' : 'input', 'note');
      if (i !== 2) n.style.minHeight = '32px';
      n.setAttribute('aria-label', key);
      n.maxLength = max;
      n.value = text;
      form.append(n);
      n.oninput = () => {
        data[i] = n.value;
        count.textContent = n.value.length + '/' + max;
        render();
      };
    });
    render();
  }
  function meta() {
    const wrap = box(viewer, 'col'),
      head = box(wrap, 'bar');
    head.append(el('b', '', 'Meta Business Suite   /   Studio Clay'), el('span', 'dim', 'Draft'));
    const body = box(wrap, 'sc pad'),
      grid = box(body, 'gridtwo'),
      form = box(grid),
      preview = box(grid, 'frame');
    const s = (sessions.meta ??= {
      caption: 'Out of the kiln this morning. Our speckled mugs are back in the studio.',
      tone: 0
    });
    box(form, 'title', 'Create post');
    const nav = box(form, 'row');
    box(form, 'row', 'Post text');
    const text = el('textarea', 'note');
    text.value = s.caption;
    text.setAttribute('aria-label', 'Post text');
    form.append(text);
    const label = box(preview, 'row', 'Studio Clay'),
      img = surface(560, 460),
      c = img.getContext('2d'),
      caption = box(preview);
    img.style.cssText = 'width:100%;display:block;margin:7px 0';
    caption.style.overflowWrap = 'anywhere';
    tabs(nav, ['Instagram', 'Facebook'], 'Instagram', (k) => {
      label.textContent = k === 'Instagram' ? 'studioclay' : 'Studio Clay';
      if (k === 'Instagram') preview.insertBefore(img, caption);
      else preview.append(img);
    });
    function paint(tone) {
      const r = seed(71);
      paintRect(c, 0, 0, 560, 460, gradient(c, 0, 0, 550, 400, '#d8b399', '#ffeece', '#986755'));
      path(c, 'M0 270L560 84V460H0Z', '#dda97f');
      c.save();
      c.shadowColor = '#38130099';
      c.shadowOffsetX = 52;
      c.shadowOffsetY = 27;
      c.shadowBlur = 24;
      const colors = tone === 'Sage' ? ['#3b4e39', '#b8c491', '#506048'] : ['#7a2d1b', '#ec8655', '#b34626'];
      c.lineWidth = 32;
      c.strokeStyle = colors[2];
      c.beginPath();
      c.arc(400, 246, 72, 0, tau);
      c.stroke();
      paintRect(c, 123, 131, 265, 231, gradient(c, 123, 0, 388, 0, ...colors), 50);
      c.restore();
      for (let i = 0; i < 570; i++) disk(c, 130 + r() * 248, 150 + r() * 190, 1.8 * r(), '#3f211978');
      c.beginPath();
      c.ellipse(255, 146, 132, 45, 0, 0, tau);
      c.fillStyle = '#4f281e';
      c.fill();
      c.lineWidth = 10;
      c.strokeStyle = colors[1];
      c.stroke();
    }
    box(form, 'row', 'Product photo');
    tabs(box(form, 'row'), ['Terracotta', 'Sage'], s.tone || 'Terracotta', (k) => {
      s.tone = k;
      paint(k);
    });
    text.oninput = () => (caption.textContent = s.caption = text.value);
    text.oninput();
  }
  function notion() {
    const wrap = box(viewer, 'split responsive'),
      nav = box(wrap, 'panelnav');
    nav.append(el('b', '', 'Private'));
    const body = box(wrap, 'sc'),
      data = (sessions.notion ??= {
        'Kyoto in spring': [
          ['Reserve the train', true],
          ['Walk the Philosopher’s Path', false],
          ['Find a ceramics class', false]
        ],
        'Packing list': [
          ['Camera', true],
          ['Film rolls', false],
          ['Rain jacket', false]
        ],
        'Food stops': [
          ['Nishiki Market', false],
          ['Soba in Gion', false]
        ]
      });
    tabs(nav, Object.keys(data), 'Kyoto in spring', (key) => {
      body.replaceChildren();
      const cover = surface(960, 204),
        c = cover.getContext('2d');
      cover.style.cssText = 'width:100%;display:block';
      body.append(cover);
      paintRect(c, 0, 0, 960, 204, gradient(c, 0, 0, 0, 204, '#ffcbbe', '#f4dec3'));
      disk(c, 625, 85, 61, '#da5135');
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(0, 210);
        for (let x = 0; x < 961; x++)
          c.lineTo(x, 94 + 32 * i + 29 * sin(x * 0.009 + i * 3) + 8 * cos(x * 0.025 + i));
        c.lineTo(960, 210);
        c.fillStyle = ['#d89889', '#a76769', '#6c424f', '#352b42'][i];
        c.fill();
      }
      const article = box(body, 'pad paper');
      box(article, 'title', key);
      const list = box(article);
      function paint() {
        list.replaceChildren();
        data[key].forEach((a, i) => {
          let row = box(list, 'row'),
            n = field(row, 'Done ' + (i + 1), '', () => (a[1] = n.checked), 'checkbox');
          n.checked = a[1];
          field(row, 'Item ' + (i + 1), a[0], (v) => (a[0] = v));
          button(
            row,
            'Remove ' + (i + 1),
            () => {
              data[key].splice(i, 1);
              paint();
            },
            'close'
          );
        });
      }
      paint();
      btn(article, 'Add item', () => {
        data[key].push(['', false]);
        paint();
        list.lastChild.querySelector('[type=text]').focus();
      });
    });
  }
  function spotify() {
    const wrap = box(viewer, 'col music'),
      main = box(wrap, 'sc'),
      hero = box(main, 'trackhero'),
      cover = surface(260, 260),
      hc = cover.getContext('2d');
    hero.append(cover);
    const info = box(hero);
    box(info, '', 'Playlist');
    box(info, 'title', 'Field recordings');
    box(info, 'dim', '3 sounds  •  3 min');
    const list = box(main, 'pad');
    list.style.paddingBlock = '7px';
    const names = ['Slow tide', 'Pine forest', 'Window rain'],
      s = (sessions.spotify ??= { at: 0, pos: 0, likes: [false, true, false] }),
      buttons = [];
    const row = box(wrap, 'bar'),
      now = el('b');
    row.append(now);
    button(row, 'Previous track', () => pick((s.at + 2) % 3), '', '‹');
    const play = button(row, 'Play sound', toggle, 'play', '', 'primary');
    button(row, 'Next track', () => pick((s.at + 1) % 3), '', '›');
    const slider = field(row, 'Seek', s.pos, (n) => (s.pos = +n), 'range', 0, 59),
      time = el('span', 'mono', '0:00');
    row.append(time);
    let context,
      source,
      filter,
      gain,
      run = false,
      id = 0,
      last = 0;
    function coverArt(c, i) {
      const r = seed(797 + i);
      paintRect(
        c,
        0,
        0,
        260,
        260,
        gradient(
          c,
          0,
          0,
          260,
          260,
          ...[
            ['#feac74', '#632454'],
            ['#dfe895', '#007577'],
            ['#7475f2', '#201542']
          ][i]
        )
      );
      disk(c, 164, 86, 53, '#fffad6');
      for (let j = 0; j < 14; j++) {
        c.beginPath();
        c.moveTo(0, 260);
        for (let x = 0; x <= 260; x++)
          c.lineTo(x, 120 + j * 11 + sin(0.038 * x - j * 0.6) * 13 + (i === 1 ? r() * 27 : 0));
        c.lineTo(260, 260);
        c.fillStyle = ['#3c143431', '#002c2639', '#0b10313b'][i];
        c.fill();
      }
      for (let j = 0; j < 3600; j++) paintRect(c, r() * 260, r() * 260, 0.85, i === 2 ? 6 : 1, '#ffffff26');
    }
    function show() {
      now.textContent = names[s.at];
      coverArt(hc, s.at);
      buttons.forEach((b, i) => press(b, s.at === i));
      play.innerHTML = ico(run ? 'pause' : 'play');
      play.setAttribute('aria-label', run ? 'Pause sound' : 'Play sound');
      positionTime();
    }
    function positionTime() {
      slider.value = Math.floor(s.pos);
      time.textContent = '0:' + String(Math.floor(s.pos)).padStart(2, '0');
    }
    function tick() {
      const current = performance.now();
      s.pos += (current - last) / 1000;
      last = current;
      if (s.pos >= 60) pick((s.at + 1) % 3);
      positionTime();
      const v =
        s.at === 0
          ? 0.056 + 0.041 * sin(s.pos * 0.75)
          : s.at === 1
            ? 0.028 + 0.012 * sin(s.pos * 1.3)
            : 0.021;
      gain.gain.setTargetAtTime(v, context.currentTime, 0.07);
    }
    function pick(i) {
      s.at = i;
      s.pos = 0;
      if (filter) filter.frequency.value = [550, 1400, 5400][i];
      show();
    }
    function stop() {
      if (!run && !context) return;
      clearInterval(id);
      run = false;
      if (context) {
        source?.stop();
        context.close().catch(() => {});
        context = null;
        source = null;
        filter = null;
      }
      show();
    }
    function toggle() {
      if (run) return stop();
      try {
        context = new AudioContext();
        filter = context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = [550, 1400, 5400][s.at];
        const buf = context.createBuffer(1, context.sampleRate * 3, context.sampleRate),
          samples = buf.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        source = context.createBufferSource();
        source.buffer = buf;
        source.loop = true;
        gain = context.createGain();
        gain.gain.value = 0;
        source.connect(filter).connect(gain).connect(context.destination);
        source.start();
        context.resume().catch(() => {
          if (run) stop();
        });
        last = performance.now();
        run = true;
        id = setInterval(tick, 100);
        show();
      } catch {
        stop();
        now.textContent = 'Audio unavailable';
      }
    }
    names.forEach((name, i) => {
      const item = box(list, 'song'),
        b = button(
          item,
          name,
          () => {
            if (i !== s.at) pick(i);
            if (!run) toggle();
          },
          '',
          name
        );
      buttons.push(b);
      const pic = surface(260, 260);
      coverArt(pic.getContext('2d'), i);
      b.prepend(pic);
      const fav = button(
        item,
        'Save ' + name,
        () => {
          s.likes[i] = !s.likes[i];
          fav.innerHTML = ico(s.likes[i] ? 'check' : 'plus');
          press(fav, s.likes[i]);
        },
        s.likes[i] ? 'check' : 'plus'
      );
      press(fav, s.likes[i]);
      item.append(el('span', 'dim', '1:00'));
    });
    cleanup = stop;
    show();
  }
  function other(tool) {
    const launchers = {
      photoshop,
      fcp: film,
      github: repo,
      html: codeApp,
      css: codeApp,
      js: codeApp,
      'react-native': timerApp,
      excel: excelApp,
      analytics,
      ads,
      meta,
      notion,
      spotify
    };
    launchers[tool](tool);
  }
  function update() {
    // Give Final Cut the whole simulated display below its menu bar.
    // Keep the Dock's position stable for the minimize/restore animation.
    const fillScreen = expanded && active?.dataset.tool === 'fcp' && !panel.hidden;
    root.classList.toggle('film-full', fillScreen);
    q('.mba-dock-floor').inert = visible && fillScreen;
    panel.classList.toggle('big', expanded);
    zoom.setAttribute('aria-pressed', String(expanded));
    zoom.setAttribute('aria-label', expanded ? 'Exit full screen' : 'Enter full screen');
    apps.forEach((b) => {
      const open = visible && b === active;
      b.toggleAttribute('data-minimized', minimized.has(b));
      b.setAttribute('aria-expanded', String(open));
    });
    onActive(visible ? apps.indexOf(active) : -1);
    q('#mba-app-name').textContent = visible
      ? active.dataset.mb || active.getAttribute('aria-label')
      : 'Essentials';
    root
      .querySelectorAll('.mba-mb-item')
      .forEach(
        (n, i) =>
          (n.textContent = (visible ? ['File', 'Edit', 'View'] : ['Creative', 'Development', 'Marketing'])[i])
      );
    position();
  }
  function pathFor(b) {
    const a = panel.getBoundingClientRect(),
      dest = b.getBoundingClientRect();
    const dx = dest.left + dest.width / 2 - a.left - a.width / 2,
      dy = dest.top + dest.height / 2 - a.top - a.height / 2;
    const norm = getComputedStyle(panel).transform;
    const frame = (p, sx, sy, opacity) => ({
      transform: norm + ' translate(' + dx * p + 'px,' + dy * p + 'px) scale(' + sx + ',' + sy + ')',
      opacity
    });
    return [
      frame(0, 1, 1, 1),
      frame(0.25, 0.68, 0.87, 1),
      frame(0.7, 0.29, 0.44, 0.88),
      frame(1, 0.055, 0.08, 0)
    ];
  }
  function open(b) {
    drag = null;
    if (visible && active === b) {
      if (expanded || x || y) resizePanel(false, true);
      if (b.matches(':focus-visible')) close.focus({ preventScroll: true });
      return;
    }
    const restoring = minimized.get(b),
      switching = visible;
    moveAnim?.cancel();
    swapAnim?.cancel();
    active = b;
    visible = true;
    expanded = restoring?.expanded ?? false;
    x = restoring?.x || 0;
    y = restoring?.y || 0;
    minimized.delete(b);
    panel.hidden = false;
    panel.inert = false;
    update();
    launch(b);
    if (restoring || !switching) moveAnim = animate(panel, pathFor(b).reverse(), restoring ? 330 : 266);
    if (b.matches(':focus-visible')) close.focus({ preventScroll: true });
    if (switching && !restoring)
      swapAnim = animate(
        viewer,
        [
          { opacity: 0.5, transform: 'translateY(2px)' },
          { opacity: 1, transform: 'none' }
        ],
        165
      );
  }
  function hide(min) {
    if (!visible) return;
    moveAnim?.cancel();
    swapAnim?.cancel();
    drag = null;
    const b = active,
      wasFocused = panel.contains(document.activeElement);
    if (min) minimized.set(b, { x, y, expanded });
    cleanup();
    cleanup = () => {};
    const base = getComputedStyle(panel).transform;
    const frames = min
      ? pathFor(b)
      : [
          { transform: base, opacity: 1 },
          { transform: base + ' scale(.975)', opacity: 0 }
        ];
    visible = false;
    panel.inert = true;
    update();
    moveAnim = animate(panel, frames, min ? 346 : 120, 0, 'cubic-bezier(.36,.03,.52,1)');
    function finish() {
      if (!visible) {
        panel.hidden = true;
        root.classList.remove('film-full');
        viewer.replaceChildren();
        controls.replaceChildren();
        esc = null;
      }
    }
    // Keep the final transparent frame until the window is actually hidden.
    // A rapid reopen cancels this particular dismissal.
    if (moveAnim) {
      const dismissal = moveAnim;
      dismissal.effect.updateTiming({ fill: 'forwards' });
      dismissal.onfinish = () => {
        if (moveAnim !== dismissal) return;
        finish();
        dismissal.cancel();
      };
    } else finish();
    if (wasFocused) b.focus({ preventScroll: true });
  }
  function resizePanel(big, center = false) {
    if (!visible) return;
    moveAnim?.cancel();
    drag = null;
    const before = panel.getBoundingClientRect();
    expanded = big;
    if (center) x = y = 0;
    update();
    const after = panel.getBoundingClientRect(),
      base = getComputedStyle(panel).transform;
    if (!after.width) return;
    const dx = before.left - after.left + (before.width - after.width) / 2,
      dy = before.top - after.top + (before.height - after.height) / 2;
    moveAnim = animate(
      panel,
      [
        {
          transform:
            base +
            ' translate(' +
            dx +
            'px,' +
            dy +
            'px) scale(' +
            before.width / after.width +
            ',' +
            before.height / after.height +
            ')'
        },
        { transform: base }
      ],
      275
    );
  }
  close.onclick = () => hide(false);
  minimize.onclick = () => hide(true);
  zoom.onclick = () => resizePanel(!expanded);
  bar.ondblclick = (e) => {
    if (!e.target.closest('button,a')) resizePanel(!expanded);
  };
  bar.onpointerdown = (e) => {
    if (!visible || expanded || e.button !== 0 || e.target.closest('button')) return;
    moveAnim?.cancel();
    bar.setPointerCapture(e.pointerId);
    drag = {
      x: e.clientX - parseFloat(panel.style.getPropertyValue('--x')),
      y: e.clientY - parseFloat(panel.style.getPropertyValue('--y')),
      id: e.pointerId
    };
  };
  bar.onpointermove = (e) => {
    if (drag && e.pointerId === drag.id) {
      x = e.clientX - drag.x;
      y = e.clientY - drag.y;
      position();
    }
  };
  bar.onlostpointercapture = () => (drag = null);

  new ResizeObserver(() => {
    if (visible) position();
  }).observe(space);
  function reset() {
    moveAnim?.cancel();
    swapAnim?.cancel();
    cleanup();
    cleanup = () => {};
    esc = null;
    drag = null;
    active = null;
    visible = false;
    expanded = false;
    minimized.clear();
    cache.clear();
    panel.inert = true;
    panel.hidden = true;
    viewer.replaceChildren();
    controls.replaceChildren();
    update();
  }
  return { open, reset };
}
