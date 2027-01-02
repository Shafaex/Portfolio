// Loaded only for the desktop About section. Each preview owns its session and
// releases its observers, media and animation frames when it leaves the screen.
function createDesktop(root, apps, onState) {
  'use strict';
  const q = (sel) => root.querySelector(sel);
  const space = q('.mba-workspace');
  const templatePanel = q('#mba-window');
  if (templatePanel) {
    templatePanel.hidden = true;
    templatePanel.inert = true;
    templatePanel.setAttribute('aria-hidden', 'true');
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const noop = () => {};
  function animate(el, frames, duration, delay = 0, easing = 'cubic-bezier(.19,.77,.24,1)') {
    if (!reduce.matches && el.animate) return el.animate(frames, { duration, delay, easing });
  }
  const windows = new Map();
  let activeWin = null;
  let topZ = 10;
  const fullScreenTools = new Set([
    'fcp',
    'illustrator',
    'photoshop',
    'figma',
    'github',
    'react-native',
    'vscode',
    'excel',
    'analytics',
    'ads',
    'meta',
    'notion',
    'spotify'
  ]);
  const trafficMarkup =
    '<div class="su-traffic">' +
      '<button type="button" aria-label="Close window"><i>' +
        '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" aria-hidden="true"><path d="M3.2 3.2 8.8 8.8M8.8 3.2 3.2 8.8"/></svg>' +
      '</i></button>' +
      '<button type="button" aria-label="Minimize window"><i>' +
        '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M2.6 6h6.8"/></svg>' +
      '</i></button>' +
      '<button type="button" aria-label="Enter full screen" aria-pressed="false"><i>' +
        '<svg class="su-glyph-expand" viewBox="0 0 12 12" fill="currentColor" stroke="none" aria-hidden="true"><path d="M3 3h4.2L3 7.2V3Zm6 6H4.8L9 4.8V9Z"/></svg>' +
        '<svg class="su-glyph-restore" viewBox="0 0 12 12" fill="currentColor" stroke="none" aria-hidden="true"><path d="M5.6 5.6H1.9l3.7-3.7v3.7Zm.8.8h3.7L6.4 10.1V6.4Z"/></svg>' +
      '</i></button>' +
    '</div>' +
    '<div class="su-category"></div>' +
    '<div class="su-controls"></div>';

  function positionWindow(win) {
    if (!win || win.panel.hidden) return;
    const limitX = Math.max(0, (space.clientWidth - win.panel.offsetWidth) / 2 - 6);
    const limitY = Math.max(0, (space.clientHeight - win.panel.offsetHeight) / 2 - 6);
    if (!win.expanded) {
      win.x = clamp(win.x, -limitX, limitX);
      win.y = clamp(win.y, -limitY, limitY);
    }
    win.panel.style.setProperty('--x', (win.expanded ? 0 : win.x) + 'px');
    win.panel.style.setProperty('--y', (win.expanded ? 0 : win.y) + 'px');
  }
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
  const symbols = {
    figma: 'Pera - Storefront',
    illustrator: 'Monarch.ai',
    photoshop: 'Blue Hour.psd',
    fcp: 'Last Train',
    excel: 'Campaigns.xlsx',
    github: 'GitHub Desktop',
    vscode: 'Visual Studio Code',
    'react-native': 'React Native DevTools',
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
  const sessions = {};
  function figma(winCtx) {
    const { panel, viewer, controls, appBtn, setCleanup, setEsc } = winCtx;
    const flavors = ['Pear + Lime', 'Peach', 'Blackberry'];
    const themes = [
      ['#ECFABE', '#153C20', '#C3E961', 'A little', 'sparkle.', 'Crisp pear with a squeeze of lime.'],
      ['#FFE3CA', '#712419', '#FFAA7E', 'Peachy', 'keen.', 'Ripe peach with a hint of ginger.'],
      ['#F1DFFF', '#361953', '#CB9CF6', 'Berry', 'bright.', 'Wild blackberry with a twist of lemon.']
    ];
    const layer = (name, type, x, y, w, h, color, extra = {}) => ({
      name,
      type,
      x,
      y,
      w,
      h,
      color,
      angle: 0,
      alpha: 100,
      blur: 18,
      offset: 9,
      ...extra
    });
    function makeFrame(variant) {
      const [paper, ink, accent, line1, line2, description] = themes[variant];
      const text = (name, content, x, y, w, h, weight = 700) =>
        layer(name, 'type', x, y, w, h, ink, { text: content, weight, font: 'Arial', size: h });
      const items = [
        layer('Background', 'rect', 0, 0, 960, 640, paper, { radius: 0 }),
        layer('Burst', 'image', 429, 81, 532, 532, accent, { key: 'burst', variant, hue: 0 }),
        layer('Can', 'image', 428, 90, 515, 515, ink, { key: 'can', variant, hue: 0 }),
        layer('Fruit', 'image', 438, 410, 186, 186, ink, { key: 'fruit', variant, hue: 0 }),
        text('Headline', line1, 47, 153, [280, 334, 260][variant], 102),
        text('Second line', line2, 47, 256, [346, 236, 287][variant], 102),
        text('Description', description, 51, 383, 389, 23, 500),
        layer('Next flavor', 'button', 51, 456, 208, 56, ink, {
          text: 'Next flavor',
          target: (variant + 1) % 3,
          radius: 28
        }),
        text('Wordmark', 'Pera', 48, 27, 103, 44, 800),
        ...flavors.map((name, i) => ({
          ...text(name, name, [474, 655, 784][i], 40, [142, 99, 146][i], 21, variant === i ? 700 : 500),
          target: i,
          alpha: variant === i ? 100 : 74
        }))
      ];
      return { items, selected: 4 };
    }
    // Static packaging and fruit illustrations are cached separately from the
    // editable frame. They can be reused in other frames via Assets.
    function art(a) {
      const { key, variant } = a,
        id = 'pera-' + key + variant;
      if (cache.has(id)) return cache.get(id);
      const n = surface(1000, 1000),
        c = n.getContext('2d'),
        rnd = seed(222);
      const [, ink, accent] = themes[variant],
        flavor = flavors[variant];
      if (key === 'can') {
        c.translate(500, 480);
        c.rotate([0.24, -0.19, 0.15][variant]);
        c.save();
        c.shadowColor = ink + '59';
        c.shadowBlur = 37;
        c.shadowOffsetX = 38;
        c.shadowOffsetY = 42;
        paintRect(c, -211, -400, 422, 837, ink, 48);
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
            ...[
              ['#60811a', '#b5e329', '#f4ff84', '#dffa42', '#bce322', '#96bd21', '#52710b'],
              ['#ad3515', '#ff7045', '#ffb677', '#ff9262', '#ff7647', '#f6603e', '#b63d1b'],
              ['#66329a', '#ac6de3', '#efc8ff', '#d39cfb', '#c280f3', '#ac62e1', '#7733b4']
            ][variant]
          ),
          46
        );
        paintRect(c, -195, -437, 390, 22, silver, 10);
        paintRect(c, -192, 442, 384, 14, silver, 6);
        c.fillStyle = '#192f0c';
        c.letterSpacing = '-12px';
        words(c, 'Pera', -194, 17, 199, ink, 800, 'Arial', 380);
        c.letterSpacing = '0px';
        c.textAlign = 'center';
        c.letterSpacing = '5px';
        words(c, flavor.toUpperCase(), 0, 85, 24, ink, 600);
        c.letterSpacing = '0px';
        words(c, 'Sparkling water    •    330 ml', 0, 380, 22, ink);
        for (let j = 0; j < 10; j++) {
          c.save();
          c.translate(0, -236);
          c.rotate((j * tau) / 10);
          paintRect(c, -9, -82, 18, 80, ink, 9);
          c.restore();
        }
        for (let i = 0; i < 380; i++) {
          const x = rnd() * 396 - 198,
            y = rnd() * 771 - 375,
            r = 1 + 6 * rnd() ** 4;
          disk(c, x, y, r, '#37450129');
          disk(c, x - r * 0.23, y - r * 0.4, r * 0.39, '#ffffff7d');
        }
      } else if (key === 'burst') {
        c.translate(500, 500);
        for (let j = 0; j < 20; j++) {
          c.rotate(tau / 20);
          paintRect(c, -52, -455, 104, 443, accent, 52);
        }
        disk(c, 0, 0, 283, accent);
      } else {
        c.shadowColor = '#16240d44';
        c.shadowBlur = 38;
        c.shadowOffsetY = 28;
        c.translate(490, 567);
        c.rotate(-0.32);
        if (variant === 0) {
          disk(c, 0, 0, 352, '#507e09');
          c.shadowColor = 'transparent';
          disk(c, 0, 0, 336, '#aac816');
          disk(c, 0, 0, 322, '#f8ffd0');
          for (let i = 0; i < 10; i++) {
            c.rotate(tau / 10);
            c.beginPath();
            c.moveTo(38, 0);
            c.arc(0, 0, 300, -0.283, 0.283);
            c.closePath();
            c.fillStyle = gradient(c, 40, 0, 300, 0, '#e8f581', '#b5d929', '#dbf257');
            c.fill();
            for (let j = 0; j < 95; j++) {
              const x = 55 + rnd() * 230,
                y = (rnd() - 0.5) * 0.47 * x;
              c.fillStyle = rnd() > 0.38 ? '#fbffbd88' : '#8ab61066';
              c.beginPath();
              c.ellipse(x, y, 10 + rnd() * 12, 3, y / x, 0, tau);
              c.fill();
            }
          }
        } else if (variant === 1) {
          for (const sign of [-1, 1]) {
            const g = c.createRadialGradient(-122, -110, 7, 0, 0, 385);
            g.addColorStop(0, '#ffdf8d');
            g.addColorStop(0.5, '#ff9d4e');
            g.addColorStop(1, '#e74133');
            c.fillStyle = g;
            c.beginPath();
            c.ellipse(sign * 102, 12, 253, 326, sign * 0.32, 0, tau);
            c.fill();
            c.shadowColor = 'transparent';
          }
          path(c, 'M0 -201Q132 -88 62 179Q160 -50 0 -201', '#dd52337f');
        } else {
          disk(c, 0, 0, 300, ink);
          c.shadowColor = 'transparent';
          for (let i = 0; i < 36; i++) {
            const r = Math.sqrt(35 - i) * 48,
              x = r * cos(i * 2.4),
              y = r * sin(i * 2.4);
            const g = c.createRadialGradient(x - 27, y - 34, 3, x, y, 93);
            g.addColorStop(0, '#d8b3ff');
            g.addColorStop(0.25, '#804093');
            g.addColorStop(1, '#200c38');
            disk(c, x, y, 89, g);
          }
        }
        c.resetTransform();
        path(
          c,
          'M478 257Q153 337 109 48Q361 18 478 257',
          gradient(c, 100, 50, 425, 265, '#86b837', '#185723')
        );
        path(c, 'M126 62L478 257Q285 324 126 62', '#133c2352');
        path(c, 'M472 259Q416 60 664 38Q680 213 472 259', '#4c911d');
      }
      cache.set(id, n);
      return n;
    }
    const s = (sessions.figma ??= {
      frames: flavors.map((_, i) => makeFrame(i)),
      index: 0,
      past: [],
      future: [],
      z: 1,
      dx: 0,
      dy: 0
    });
    const frame = () => s.frames[s.index],
      selected = () => frame().items[frame().selected];
    function draw(c, f) {
      c.save();
      c.scale(c.canvas.width / 960, c.canvas.height / 640);
      c.clearRect(0, 0, 960, 640);
      for (const a of f.items) {
        if (a.off) continue;
        c.save();
        c.translate(a.x + a.w / 2, a.y + a.h / 2);
        c.rotate((a.angle * Math.PI) / 180);
        c.translate(-a.w / 2, -a.h / 2);
        c.globalAlpha = a.alpha / 100;
        if (a.shadow) {
          const scale = c.canvas.width / 960;
          c.shadowColor = '#16132455';
          c.shadowBlur = a.blur * scale;
          c.shadowOffsetY = a.offset * scale;
        }
        if (a.type === 'rect' || a.type === 'button') {
          paintRect(c, 0, 0, a.w, a.h, a.color, Math.min(a.radius, a.w / 2, a.h / 2));
          if (a.type === 'button') {
            words(c, a.text, a.w * 0.14, a.h * 0.63, a.h * 0.39, '#fff', 600, 'Arial', a.w * 0.58);
            words(c, '→', a.w * 0.75, a.h * 0.65, a.h * 0.49, '#fff', 500);
          }
        } else if (a.type === 'circle') {
          c.fillStyle = a.color;
          c.beginPath();
          c.ellipse(a.w / 2, a.h / 2, a.w / 2, a.h / 2, 0, 0, tau);
          c.fill();
        } else if (a.type === 'image') {
          if (a.hue) c.filter = 'hue-rotate(' + a.hue + 'deg)';
          c.drawImage(art(a), 0, 0, a.w, a.h);
        } else {
          c.letterSpacing = -(a.size * (a.size > 30 ? 0.05 : 0.026)) + 'px';
          words(c, a.text, 0, (a.h + a.size * 0.72) / 2, a.size, a.color, a.weight, a.font, a.w);
        }
        c.restore();
      }
      c.restore();
    }
    const left = box(viewer, 'side fg-file'),
      stage = box(viewer, 'stage'),
      right = box(viewer, 'side inspect');
    const board = box(stage, 'artboard'),
      label = box(board, 'boardname'),
      pic = surface(1920, 1280),
      c = pic.getContext('2d'),
      links = box(board, 'fg-links'),
      selection = box(board, 'box'),
      badge = box(selection, 'fg-badge');
    board.prepend(pic);
    pic.setAttribute('aria-label', 'Pera - Storefront artboard');
    const guides = ['x', 'y'].map((axis) => box(board, 'fg-guide fg-' + axis));
    for (let i = 0; i < 4; i++) {
      const handle = el('i');
      handle.dataset.corner = i;
      handle.style.left = (i % 2) * 100 + '%';
      handle.style.top = Math.floor(i / 2) * 100 + '%';
      selection.append(handle);
    }
    selection.append(badge);
    let mode = 'move',
      show = false,
      assets = false,
      prototype = false,
      grab = null,
      pan = false,
      page = s.index,
      renderId = 0;
    let inline;
    const toolbar = box(stage, 'toolbox'),
      tools = {};
    const placed = (n, a) =>
      Object.assign(n.style, {
        left: a.x / 9.6 + '%',
        top: a.y / 6.4 + '%',
        width: a.w / 9.6 + '%',
        height: a.h / 6.4 + '%',
        transform: 'rotate(' + a.angle + 'deg)'
      });
    const control = (p, name, fn, icon = '', text = '', cls = '') => {
      const b = button(p, name, fn, icon, text, cls);
      b.title = name;
      return b;
    };
    const icons = {
      redo: 'M16 4l5 5-5 5M21 9H9a5 5 0 0 0 0 10h4',
      save: 'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',
      duplicate: 'M9 9h12v12H9zM15 6V3H3v12h3',
      trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
      up: 'M5 15l7-7 7 7'
    };
    function glyph(p, name, fn, key) {
      const b = control(p, name, fn, 'plus');
      b.querySelector('path').setAttribute('d', icons[key]);
      return b;
    }
    function pop(side) {
      for (const n of [left, right]) if (n !== side) n.classList.remove('pop');
      side.classList.toggle('pop');
    }
    const files = control(controls, 'Layers panel', () => pop(left), 'left', '', 'smallonly left');
    const props = control(controls, 'Properties panel', () => pop(right), 'right', '', 'smallonly right');
    const present = control(controls, 'Present design', () => preview(!show), 'play');
    glyph(
      controls,
      'Export frame as PNG',
      () => {
        inline?.blur();
        paint();
        const filename = 'Pera - ' + flavors[show ? page : s.index] + '.png';
        pic.toBlob((blob) => {
          if (!blob) return;
          const a = el('a');
          a.href = URL.createObjectURL(blob);
          a.download = filename;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 30000);
        });
      },
      'save'
    );
    function openFrame(i, transition = 'Slide') {
      if (show) {
        page = i;
        paint();
        if (transition === 'Dissolve') animate(board, [{ opacity: 0.25 }, { opacity: 1 }], 200);
        if (transition === 'Slide')
          animate(
            board,
            [
              { opacity: 0.6, transform: 'translate(-45%,-50%)' },
              { opacity: 1, transform: 'translate(-50%,-50%)' }
            ],
            200
          );
        present.focus({ preventScroll: true });
      } else {
        s.index = i;
        assets = false;
        left.classList.remove('pop');
        magnify(0);
        refresh();
      }
    }
    function preview(value) {
      show = value;
      page = s.index;
      viewer.classList.toggle('present', show);
      files.hidden = props.hidden = show;
      present.innerHTML = ico(show ? 'close' : 'play');
      present.setAttribute('aria-label', (present.title = show ? 'Exit presentation' : 'Present design'));
      left.classList.remove('pop');
      right.classList.remove('pop');
      fit();
      paint();
      present.focus({ preventScroll: true });
    }
    setEsc(() => {
      if (show) {
        preview(false);
        return true;
      }
      for (const n of [left, right])
        if (n.classList.contains('pop') && n.classList.contains('side')) {
          n.classList.remove('pop');
          stage.focus({ preventScroll: true });
          return true;
        }
      return false;
    });
    function state() {
      return JSON.stringify({ frames: s.frames, index: s.index });
    }
    function snapshot() {
      s.past.push(state());
      if (s.past.length > 36) s.past.shift();
      s.future.length = 0;
      undo.disabled = false;
      redo.disabled = true;
    }
    function history(back) {
      const from = back ? s.past : s.future,
        to = back ? s.future : s.past;
      if (!from.length || grab) return;
      to.push(state());
      Object.assign(s, JSON.parse(from.pop()));
      refresh();
    }
    function commit(fn) {
      snapshot();
      fn();
      refresh();
    }
    function choose(tool) {
      mode = tool;
      for (const [id, b] of Object.entries(tools)) press(b, id === mode);
      stage.style.cursor = mode === 'hand' ? 'grab' : 'default';
      paint();
    }
    function select(i) {
      frame().selected = i;
      mode = 'move';
      refresh();
    }
    function inlineText() {
      const a = selected();
      if (a.type !== 'type') {
        editText();
        return;
      }
      prototype = false;
      inspector();
      const original = a.text;
      inline = field(board, 'Edit on canvas', a.text, (v) => {
        a.text = v;
        right.querySelector('[aria-label="Edit text"]').value = v;
        updateThumb();
        schedule();
      });
      inline.className = 'fg-inline';
      inline.maxLength = 70;
      placed(inline, a);
      Object.assign(inline.style, {
        fontFamily: a.font,
        fontWeight: a.weight,
        color: a.color,
        fontSize: (a.size * board.getBoundingClientRect().width) / 960 + 'px',
        letterSpacing: a.size > 30 ? '-.05em' : '-.026em'
      });
      inline.onblur = () => {
        if (original !== a.text) {
          const value = a.text;
          a.text = original;
          snapshot();
          a.text = value;
        }
        inline.remove();
        inline = null;
        paint();
      };
      inline.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          if (e.key === 'Escape') {
            a.text = original;
            right.querySelector('[aria-label="Edit text"]').value = a.text;
            updateThumb();
          }
          stage.focus({ preventScroll: true });
        }
      };
      inline.select();
      paint();
    }
    function editText() {
      if (selected().text == null) return;
      prototype = false;
      if (!right.offsetWidth) pop(right);
      inspector();
      right.querySelector('[aria-label="Edit text"]').select();
    }
    function add(a) {
      commit(() => {
        mode = 'move';
        prototype = false;
        frame().selected = frame().items.push(a) - 1;
        left.classList.remove('pop');
      });
      if (a.type === 'type') editText();
    }
    function duplicate() {
      const a = selected();
      add({ ...a, x: a.x + 18, y: a.y + 18, name: a.name + ' copy', off: false });
    }
    function remove() {
      if (frame().items.length === 1) return;
      commit(() => {
        const f = frame();
        f.items.splice(f.selected, 1);
        f.selected = Math.min(f.selected, f.items.length - 1);
      });
    }
    function reorder(step) {
      const f = frame();
      if (!f.items[f.selected + step]) return;
      commit(() => {
        f.items.splice(f.selected + step, 0, ...f.items.splice(f.selected, 1));
        f.selected += step;
      });
    }
    for (const [id, name, fn] of [
      ['move', 'Move', () => choose('move')],
      ['hand', 'Pan', () => choose('hand')],
      [
        'rect',
        'Add rectangle',
        () => add(layer('Rectangle', 'rect', 356, 242, 248, 156, '#FF7137', { radius: 18 }))
      ],
      ['circle', 'Add ellipse', () => add(layer('Ellipse', 'circle', 400, 240, 160, 160, '#9462F7'))],
      [
        'type',
        'Add text',
        () =>
          add(
            layer('Text', 'type', 290, 270, 320, 72, '#111111', {
              text: 'Text',
              size: 72,
              font: 'Arial',
              weight: 700
            })
          )
      ]
    ])
      tools[id] = control(toolbar, name, fn, id);
    toolbar.append(el('hr'));
    const undo = control(toolbar, 'Undo', () => history(true), 'undo'),
      redo = glyph(toolbar, 'Redo', () => history(false), 'redo');
    toolbar.append(el('hr'));
    control(toolbar, 'Zoom out', () => magnify(0.8), 'minus');
    const zoomText = control(toolbar, 'Fit canvas', () => magnify(0), '', '100%', 'fg-zoom');
    control(toolbar, 'Zoom in', () => magnify(1.25), 'plus');
    function magnify(f) {
      const next = f ? clamp(s.z * f, 0.38, 5) : 1;
      s.dx = f ? (s.dx * next) / s.z : 0;
      s.dy = f ? (s.dy * next) / s.z : 0;
      s.z = next;
      fit();
    }
    function fit() {
      const w =
        Math.max(
          1,
          Math.min(stage.clientWidth - (show ? 12 : 40), (stage.clientHeight - (show ? 12 : 92)) * 1.5)
        ) * (show ? 1 : s.z);
      s.dx = clamp(s.dx, -w / 2, w / 2);
      s.dy = clamp(s.dy, -w / 3, w / 3);
      board.style.width = w + 'px';
      board.style.height = w / 1.5 + 'px';
      board.style.marginTop = (show ? 0 : s.dy - 18) + 'px';
      board.style.marginLeft = (show ? 0 : s.dx) + 'px';
      if (inline) inline.style.fontSize = (selected().size * w) / 960 + 'px';
      zoomText.textContent = Math.round(w / 9.6) + '%';
    }
    function paint() {
      if (renderId) {
        cancelAnimationFrame(renderId);
        renderId = 0;
      }
      const f = show ? s.frames[page] : frame(),
        a = f.items[f.selected];
      if (inline) draw(c, { items: f.items.filter((item) => item !== a) });
      else draw(c, f);
      label.textContent = 'Desktop / ' + flavors[show ? page : s.index];
      selection.hidden = !!inline || show || a.off || mode === 'hand';
      placed(selection, a);
      badge.classList.toggle('fg-above', a.y > 90);
      badge.textContent = a.w + ' × ' + a.h;
      links.replaceChildren();
      if (show || prototype)
        for (const [i, item] of f.items.entries()) {
          if (item.off || item.target == null) continue;
          const n = control(
            links,
            show ? 'Go to ' + flavors[item.target] : 'Edit link for ' + item.name,
            () => (show ? openFrame(item.target, item.transition) : select(i))
          );
          placed(n, item);
          n.dataset.dest = item.target;
        }
    }
    function schedule() {
      if (!renderId) renderId = requestAnimationFrame(paint);
    }
    function filePanel() {
      const scroll = left.querySelector('.fg-scroll')?.scrollTop || 0;
      left.replaceChildren();
      const head = box(left, 'row spread'),
        logo = appBtn.querySelector('img').cloneNode();
      logo.className = 'logo';
      logo.alt = '';
      head.append(logo, el('span', 'dim', 'Drafts'));
      box(left, 'doc', symbols.figma);
      const tabs = box(left, 'tabbar');
      for (const text of ['File', 'Assets']) {
        press(
          control(
            tabs,
            text,
            () => {
              assets = text === 'Assets';
              refresh();
            },
            '',
            text
          ),
          assets === (text === 'Assets')
        );
      }
      if (assets) {
        const sec = box(left, 'section fg-scroll');
        box(sec, 'row', 'Local components');
        const grid = box(sec, 'fg-assets');
        for (let j = 0; j < flavors.length; j++) {
          const f = makeFrame(j);
          for (const item of [f.items[2], f.items[3]]) {
            const b = control(grid, 'Insert ' + flavors[j] + ' ' + item.name, () =>
              add({ ...item, x: 300, y: 145, w: 350, h: 350, name: flavors[j] + ' ' + item.name })
            );
            const thumb = surface(128, 128);
            thumb.getContext('2d').drawImage(art(item), 0, 0, 128, 128);
            b.append(thumb);
            b.style.backgroundColor = themes[j][0];
          }
        }
        return;
      }
      const frames = box(left, 'section');
      frames.append(el('b', 'row', 'Frames'));
      const strip = box(frames, 'fg-frames');
      for (const [i, name] of flavors.entries()) {
        const b = control(strip, 'Open ' + name, () => openFrame(i));
        const thumb = surface(144, 96);
        draw(thumb.getContext('2d'), s.frames[i]);
        b.append(thumb);
        press(b, i === s.index);
      }
      const header = box(left, 'row spread fg-count');
      header.append(el('b', '', 'Layers'), el('span', 'dim', frame().items.length));
      const list = box(left, 'fg-scroll');
      for (let i = frame().items.length - 1; i >= 0; i--) {
        const a = frame().items[i],
          line = box(list, 'row');
        const b = control(
          line,
          'Select ' + a.name,
          () => {
            select(i);
            left.classList.remove('pop');
          },
          a.type === 'button' ? 'rect' : a.type,
          '',
          'layer'
        );
        b.append(el('span', '', a.name));
        press(b, i === frame().selected);
        line.classList.toggle('fg-active', i === frame().selected);
        const eye = control(
          line,
          (a.off ? 'Show ' : 'Hide ') + a.name,
          () => commit(() => (a.off = !a.off)),
          'eye'
        );
        line.classList.toggle('fg-hidden', !!a.off);
        eye.style.opacity = a.off ? 0.22 : 0.75;
      }
      list.scrollTop = scroll;
      const row = list.querySelector('.fg-active');
      if (
        row.offsetTop < list.scrollTop ||
        row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight
      )
        list.scrollTop = row.offsetTop - list.clientHeight / 2;
      const actions = box(left, 'row fg-actions');
      glyph(actions, 'Bring forward', () => reorder(1), 'up').disabled =
        frame().selected === frame().items.length - 1;
      control(actions, 'Send backward', () => reorder(-1), 'down').disabled = !frame().selected;
      glyph(actions, 'Duplicate layer', duplicate, 'duplicate');
      glyph(actions, 'Delete layer', remove, 'trash').disabled = frame().items.length === 1;
    }
    function watch(n) {
      let fresh = true;
      n.addEventListener(
        'input',
        () => {
          if (fresh) snapshot();
          fresh = false;
        },
        true
      );
      n.addEventListener('change', () => {
        fresh = true;
      });
      n.addEventListener('blur', () => {
        fresh = true;
      });
    }
    function dropdown(p, label, choices, value, action) {
      const n = el('select');
      n.setAttribute('aria-label', label);
      choices.forEach(([key, text]) => {
        const opt = el('option', '', text);
        opt.value = key;
        n.append(opt);
      });
      n.value = value;
      n.onchange = () => commit(() => action(n.value));
      p.append(n);
      return n;
    }
    function inspector() {
      const a = selected();
      const prev = right.querySelector('.fg-scroll');
      const top = prev?.owner === a && prev?.dataset.tab === String(prototype) ? prev.scrollTop : 0;
      right.replaceChildren();
      const tabs = box(right, 'tabbar fg-tabs');
      for (const name of ['Design', 'Prototype']) {
        press(
          control(
            tabs,
            name,
            () => {
              prototype = name === 'Prototype';
              refresh();
            },
            '',
            name
          ),
          prototype === (name === 'Prototype')
        );
      }
      const scroll = box(right, 'fg-scroll');
      scroll.owner = a;
      scroll.dataset.tab = String(prototype);
      const info = box(scroll, 'section'),
        head = box(info, 'row spread');
      head.append(el('b', 'fg-title', a.name));
      control(head, 'Toggle layer visibility', () => commit(() => (a.off = !a.off)), 'eye');
      if (prototype) {
        const group = box(scroll, 'section');
        group.append(el('b', 'row', 'Interactions'));
        box(group, 'row dim', 'On click');
        dropdown(
          group,
          'Destination',
          [['', 'None'], ...flavors.map((n, i) => [i, 'Go to ' + n])],
          a.target ?? '',
          (v) => (a.target = v === '' ? null : +v)
        );
        if (a.target != null) {
          box(group, 'row dim', 'Animation');
          dropdown(
            group,
            'Animation',
            ['Slide', 'Dissolve', 'Instant'].map((n) => [n, n]),
            a.transition || 'Slide',
            (v) => (a.transition = v)
          );
          const dest = control(group, 'Open destination', () => openFrame(a.target), '', '', 'fg-target');
          const sample = surface(300, 200);
          draw(sample.getContext('2d'), s.frames[a.target]);
          dest.append(sample);
        }
        control(group, 'Play prototype', () => preview(true), 'play', 'Play prototype', 'primary fg-play');
        const flows = box(scroll, 'section');
        flows.append(el('b', 'row', 'Linked layers'));
        frame().items.forEach((item, i) => {
          if (item.target != null && !item.off)
            control(flows, 'Connect ' + item.name, () => select(i), 'branch', item.name, 'layer');
        });
        scroll.scrollTop = top;
        return;
      }
      function pair(p, key, label, min = -1920, max = 1920, short = label) {
        const g = box(p, 'pair');
        g.append(el('span', 'dim', short));
        const n = field(
          g,
          label,
          a[key],
          (v) => {
            if (v !== '') {
              a[key] = clamp(Math.round(+v), min, max);
              schedule();
            }
          },
          'number',
          min,
          max
        );
        watch(n);
        n.onblur = () => (n.value = a[key]);
        return n;
      }
      const align = box(info, 'fg-align');
      for (const [key, dim, extent] of [
        ['x', 'w', 960],
        ['y', 'h', 640]
      ]) {
        for (const [idx, text] of (key === 'x'
          ? ['Align left', 'Center X', 'Align right']
          : ['Align top', 'Center Y', 'Align bottom']
        ).entries()) {
          const b = control(
            align,
            text,
            () =>
              commit(() => {
                a[key] = Math.round(((extent - a[dim]) * idx) / 2);
              }),
            'plus'
          );
          const pos = 3 + idx * 9;
          b.querySelector('path').setAttribute(
            'd',
            'M' + pos + ' 3v18M' + (pos - idx * 7) + ' 6h14v3h-14zM' + (pos - idx * 4) + ' 14h8v3h-8z'
          );
          if (key === 'y') b.firstChild.style.transform = 'rotate(90deg)';
        }
      }
      const pos = box(info, 'row');
      pair(pos, 'x', 'X');
      pair(pos, 'y', 'Y');
      const dimensions = box(info, 'row');
      pair(dimensions, 'w', 'W', 5);
      pair(dimensions, 'h', 'H', 5);
      const effects = box(info, 'row');
      pair(effects, 'angle', 'Rotation', -360, 360, '°');
      pair(effects, 'alpha', 'Opacity', 0, 100, '%');
      if (a.radius !== undefined) pair(box(info, 'row'), 'radius', 'Corner radius', 0, 960, 'Radius');
      if (a.text != null) {
        const typography = box(scroll, 'section');
        typography.append(el('b', 'row', a.type === 'type' ? 'Typography' : 'Label'));
        const content = field(typography, 'Edit text', a.text, (v) => {
          a.text = v;
          schedule();
        });
        content.maxLength = 70;
        watch(content);
        if (a.type === 'type') {
          const font = box(typography, 'row');
          dropdown(
            font,
            'Font family',
            ['Arial', 'Helvetica Neue', 'Georgia', 'Menlo', 'Arial Black'].map((n) => [n, n]),
            a.font,
            (v) => (a.font = v)
          );
          const weight = box(typography, 'row');
          dropdown(
            weight,
            'Font weight',
            [
              [400, 'Regular'],
              [500, 'Medium'],
              [600, 'Semibold'],
              [700, 'Bold'],
              [800, 'Extra Bold']
            ],
            a.weight,
            (v) => (a.weight = +v)
          );
          pair(weight, 'size', 'Font size', 6, 420, 'T');
        }
      }
      const fill = box(scroll, 'section'),
        isImage = a.type === 'image',
        heading = box(fill, 'row spread');
      heading.append(el('b', '', isImage ? 'Hue' : 'Fill'));
      if (isImage) {
        const v = el('span', 'dim', a.hue + '°');
        heading.append(v);
        watch(
          field(
            fill,
            'Hue rotation',
            a.hue,
            (val) => {
              a.hue = +val;
              v.textContent = val + '°';
              schedule();
            },
            'range',
            0,
            360
          )
        );
      } else {
        const color = field(
          heading,
          'Fill color',
          a.color,
          (v) => {
            a.color = v;
            hex.value = v.toUpperCase();
            schedule();
          },
          'color'
        );
        const hex = field(heading, 'Hex color', a.color, (v) => {
          if (/^#?[a-f0-9]{6}$/i.test(v)) {
            a.color = '#' + v.slice(-6);
            color.value = a.color;
            schedule();
          }
        });
        hex.maxLength = 7;
        hex.onblur = () => (hex.value = a.color.toUpperCase());
        watch(color);
        watch(hex);
      }
      const swatches = box(fill, 'swatches');
      for (const [i, col] of [
        ...themes[s.index].slice(0, 3),
        '#FF6534',
        '#A478FF',
        '#FFFFFF',
        '#15151B'
      ].entries()) {
        const b = control(swatches, isImage ? 'Hue ' + i * 51 + ' degrees' : 'Apply ' + col, () =>
          commit(() => {
            if (isImage) a.hue = i * 51;
            else a.color = col;
          })
        );
        b.style.backgroundColor = isImage ? 'hsl(' + (75 + i * 51) + ' 76% 56%)' : col;
      }
      const effectsPanel = box(scroll, 'section');
      const shadow = el('label', 'row', 'Drop shadow'),
        toggle = el('input');
      toggle.type = 'checkbox';
      toggle.checked = !!a.shadow;
      toggle.onchange = () => commit(() => (a.shadow = toggle.checked));
      shadow.prepend(toggle);
      effectsPanel.append(el('b', 'row', 'Effects'), shadow);
      if (a.shadow) {
        const fields = box(effectsPanel, 'row');
        pair(fields, 'blur', 'Shadow blur', 0, 80, 'Blur');
        pair(fields, 'offset', 'Shadow offset', -80, 80, 'Y');
      }
      const more = box(scroll, 'section more');
      control(
        more,
        'Export selected frame',
        () => controls.querySelector('[aria-label="Export frame as PNG"]').click(),
        'image',
        'Export PNG',
        'fg-export'
      );
      scroll.scrollTop = top;
    }
    function refresh() {
      if (left.contains(document.activeElement) || right.contains(document.activeElement))
        stage.focus({ preventScroll: true });
      undo.disabled = !s.past.length;
      redo.disabled = !s.future.length;
      filePanel();
      inspector();
      choose(mode);
      fit();
    }
    function point(e) {
      const b = board.getBoundingClientRect();
      return [((e.clientX - b.x) * 960) / b.width, ((e.clientY - b.y) * 640) / b.height];
    }
    function hit(e) {
      const [x, y] = point(e);
      if (x < 0 || x > 960 || y < 0 || y > 640) return -1;
      return frame().items.findLastIndex((a) => {
        if (a.off) return false;
        const t = (a.angle * Math.PI) / 180,
          dx = x - a.x - a.w / 2,
          dy = y - a.y - a.h / 2;
        const u = dx * cos(t) + dy * sin(t) + a.w / 2,
          v = dy * cos(t) - dx * sin(t) + a.h / 2;
        if (u < 0 || v < 0 || u >= a.w || v >= a.h) return false;
        if (a.type === 'image')
          return (
            art(a)
              .getContext('2d')
              .getImageData((u * 1000) / a.w, (v * 1000) / a.h, 1, 1).data[3] > 40
          );
        if (a.type === 'circle') return (u / a.w - 0.5) ** 2 + (v / a.h - 0.5) ** 2 <= 0.25;
        return true;
      });
    }
    stage.tabIndex = -1;
    stage.onpointerdown = (e) => {
      if (e.button !== 0 || show || grab || e.target.closest('button,.toolbox,input')) return;
      e.preventDefault();
      stage.focus({ preventScroll: true });
      left.classList.remove('pop');
      right.classList.remove('pop');
      const hand = pan || mode === 'hand',
        corner = e.target.dataset.corner;
      if (!hand && corner === undefined) {
        const i = hit(e);
        if (i < 0) return;
        if (i !== frame().selected) select(i);
      }
      grab = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        dx: s.dx,
        dy: s.dy,
        hand,
        corner,
        original: { ...selected() },
        scale: 960 / board.getBoundingClientRect().width
      };
      stage.setPointerCapture(e.pointerId);
    };
    stage.ondblclick = (e) => {
      if (!show && !inline && !e.target.closest('button,.toolbox') && hit(e) === frame().selected)
        inlineText();
    };
    function snap(v, axis, e) {
      const a = selected(),
        key = axis ? 'y' : 'x',
        dim = axis ? 'h' : 'w',
        length = axis ? 640 : 960;
      let nearest = e.altKey ? 0 : 3 * grab.scale,
        result = v;
      const targets = [0, length / 2, length];
      for (const item of frame().items)
        if (item !== a && !item.off && !item.angle)
          targets.push(item[key], item[key] + item[dim] / 2, item[key] + item[dim]);
      const guide = guides[axis];
      guide.hidden = true;
      for (const target of targets)
        for (const offset of [0, a[dim] / 2, a[dim]]) {
          const delta = Math.abs(target - offset - v);
          if (delta < nearest) {
            nearest = delta;
            result = target - offset;
            guide.hidden = false;
            guide.style[axis ? 'top' : 'left'] = (target / length) * 100 + '%';
          }
        }
      return Math.round(result);
    }
    stage.onpointermove = (e) => {
      const g = grab;
      if (!g || g.id !== e.pointerId) return;
      const u = e.clientX - g.x,
        v = e.clientY - g.y;
      if (g.hand) {
        s.dx = g.dx + u;
        s.dy = g.dy + v;
        fit();
        return;
      }
      if (!g.moved) {
        if (Math.hypot(u, v) < 1.5) return;
        snapshot();
        g.moved = true;
      }
      const a = selected(),
        o = g.original;
      if (g.corner != null) {
        const rad = (o.angle * Math.PI) / 180,
          co = cos(rad),
          si = sin(rad),
          sx = g.corner % 2 ? 1 : -1,
          sy = g.corner > 1 ? 1 : -1;
        a.w = clamp(Math.round(o.w + sx * (u * co + v * si) * g.scale), 5, 1920);
        a.h = clamp(
          Math.round(e.shiftKey ? (a.w * o.h) / o.w : o.h + sy * (v * co - u * si) * g.scale),
          5,
          1920
        );
        if (a.type === 'type') a.size = clamp(Math.round((o.size * a.h) / o.h), 6, 420);
        const dw = a.w - o.w,
          dh = a.h - o.h;
        a.x = Math.round(o.x + (sx * dw * co - sy * dh * si - dw) / 2);
        a.y = Math.round(o.y + (sx * dw * si + sy * dh * co - dh) / 2);
      } else {
        a.x = snap(o.x + u * g.scale, 0, e);
        a.y = snap(o.y + v * g.scale, 1, e);
      }
      for (const [key, title] of [
        ['x', 'X'],
        ['y', 'Y'],
        ['w', 'W'],
        ['h', 'H'],
        ['size', 'Font size']
      ]) {
        const n = right.querySelector('[aria-label="' + title + '"]');
        if (n) n.value = a[key];
      }
      schedule();
    };
    for (const n of guides) n.hidden = true;
    stage.onpointerup = stage.onlostpointercapture = (e) => {
      if (grab?.id !== e.pointerId) return;
      for (const n of guides) n.hidden = true;
      if (grab.moved) updateThumb();
      grab = null;
    };
    function updateThumb() {
      const n = left.querySelector('.fg-frames [aria-pressed=true] canvas');
      if (n) draw(n.getContext('2d'), frame());
    }
    right.onchange = updateThumb;
    stage.onwheel = (e) => {
      if (show || (!e.metaKey && !e.ctrlKey)) return;
      e.preventDefault();
      magnify(Math.exp(-e.deltaY * 0.008));
    };
    function keys(e) {
      if (grab || e.altKey) return;
      if (e.target.closest('input,select,textarea')) {
        if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
          e.preventDefault();
          stage.focus({ preventScroll: true });
        }
        return;
      }
      const k = e.key.toLowerCase();
      if (show) {
        if (k === 'arrowleft' || k === 'arrowright') {
          e.preventDefault();
          openFrame((page + (k === 'arrowright' ? 1 : 2)) % 3);
        }
        return;
      }
      if (e.metaKey || e.ctrlKey) {
        if (k === 'z') {
          e.preventDefault();
          history(!e.shiftKey);
        }
        if (k === 'd') {
          e.preventDefault();
          duplicate();
        }
        if (k === '0') {
          e.preventDefault();
          magnify(0);
        }
        return;
      }
      if (k === ' ' && !e.target.closest('button')) {
        e.preventDefault();
        pan = true;
        return;
      }
      const id = { v: 'move', h: 'hand', r: 'rect', o: 'circle', t: 'type' }[k];
      if (id && !e.repeat) {
        e.preventDefault();
        tools[id].click();
      }
      if (k === 'delete' || k === 'backspace') {
        e.preventDefault();
        remove();
      }
      if (k.startsWith('arrow')) {
        e.preventDefault();
        if (!e.repeat) snapshot();
        const step = e.shiftKey ? 10 : 1;
        selected().x += step * ((k === 'arrowright') - (k === 'arrowleft'));
        selected().y += step * ((k === 'arrowdown') - (k === 'arrowup'));
        refresh();
      }
    }
    function release(e) {
      if (e.key === ' ' || e.type === 'blur') pan = false;
    }
    const observer = new ResizeObserver(() => {
      for (const n of [left, right])
        if (n.classList.contains('pop') && getComputedStyle(n).position !== 'absolute')
          n.classList.remove('pop');
      fit();
    });
    observer.observe(stage);
    panel.addEventListener('keydown', keys);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', release);
    setCleanup(() => {
      inline?.blur();
      observer.disconnect();
      cancelAnimationFrame(renderId);
      panel.removeEventListener('keydown', keys);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', release);
    });
    refresh();
    stage.focus({ preventScroll: true });
  }
  // Monarch.ai is built from SVG paths. An anchor stores its position and
  // the incoming and outgoing control points in the object's local space.
  function illustrator(winCtx) {
    const { panel, viewer, controls, setCleanup, setEsc } = winCtx;
    const ink = '#202034',
      ivory = '#fff4d7',
      orange = '#ff761d',
      gold = '#ffbd38',
      blue = '#308bff';
    const ns = 'http://www.w3.org/2000/svg';
    function svg(parent, tag, attrs = {}, text = '') {
      const n = document.createElementNS(ns, tag);
      for (const [key, value] of Object.entries(attrs)) n.setAttribute(key, value);
      if (text) n.textContent = text;
      parent?.append(n);
      return n;
    }
    const path = (p, d, fill, stroke = 'none', width = 0) =>
      svg(p, 'path', { d, fill, stroke, 'stroke-width': width });
    const round = (n) => Math.round(n * 10) / 10;
    const anchor = (x, y) => [x, y, x, y, x, y];
    function curve(points, closed) {
      if (!points.length) return '';
      let d = 'M' + points[0][0] + ' ' + points[0][1];
      for (let i = 1; i < points.length + (closed ? 1 : 0); i++) {
        const a = points[i - 1],
          b = points[i % points.length];
        d += 'C' + [a[4], a[5], b[2], b[3], b[0], b[1]].join(' ');
      }
      return d + (closed ? 'Z' : '');
    }
    function item(name, type, x, y, w, h, fill, extra = {}) {
      return {
        name,
        type,
        x,
        y,
        w,
        h,
        fill,
        stroke: ink,
        weight: 0,
        opacity: 100,
        angle: 0,
        bw: w,
        bh: h,
        closed: true,
        ...extra
      };
    }
    function makeDocument() {
      const objects = [
        item('Specimen plate', 'plate', 0, 0, 960, 640, '#fbf3df', { locked: true }),
        item('Solar disc', 'ellipse', 293, 117, 374, 374, '#f5dfad')
      ];
      const fore = [
        [0, 197, 20, 123, 10, 215],
        [124, 260, 65, 255, 219, 267],
        [284, 190, 248, 231, 323, 143],
        [335, 27, 355, 62, 317, -16],
        [173, 54, 240, 11, 96, 100]
      ];
      const hind = [
        [4, 7, -3, 93, 125, -18],
        [208, 58, 178, 29, 268, 118],
        [198, 186, 250, 159, 180, 200],
        [123, 216, 162, 228, 81, 226],
        [49, 170, 50, 200, 16, 148]
      ];
      for (const [label, p, y, w, h, color] of [
        ['Hindwing', hind, 306, 246, 218, '#ff5826'],
        ['Forewing', fore, 86, 343, 260, orange]
      ]) {
        for (const flip of [true, false])
          objects.push(
            item(
              (flip ? 'Left ' : 'Right ') + label.toLowerCase(),
              'path',
              flip ? 480 - w : 480,
              y,
              w,
              h,
              color,
              {
                pattern: label,
                flip,
                points: p.map((a) => a.map((v, i) => (flip && i % 2 === 0 ? w - v : v))),
                stroke: ink,
                weight: 5
              }
            )
          );
      }
      objects.push(
        item('Body', 'body', 454, 248, 52, 227, ink),
        item('Caption', 'type', 305, 546, 350, 53, ink, { text: 'The Monarch', font: 'Georgia' })
      );
      return { items: objects, selected: 5 };
    }
    const s = (sessions.illustrator ??= { doc: makeDocument(), past: [], future: [], zoom: 1, dx: 0, dy: 0 });
    const selected = () => s.doc.items[s.doc.selected];
    const wrap = box(viewer, 'ai-editor'),
      options = box(wrap, 'ai-options'),
      work = box(wrap, 'ai-work'),
      rail = box(work, 'ai-tools'),
      center = box(work, 'ai-center'),
      stage = box(center, 'ai-space'),
      foot = box(center, 'ai-foot'),
      sidebar = box(work, 'ai-side'),
      tabs = box(sidebar, 'ai-tabs'),
      properties = box(sidebar, 'ai-props'),
      layers = box(sidebar, 'ai-layers');
    wrap.tabIndex = -1;
    const sheet = box(stage, 'ai-sheet'),
      caption = box(sheet, 'ai-caption', '01 - Artboard 1');
    const art = svg(sheet, 'svg', {
      viewBox: '0 0 960 640',
      width: 960,
      height: 640,
      'aria-label': 'Monarch vector artboard',
      fill: 'none',
      stroke: 'none',
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round'
    });
    const overlay = svg(sheet, 'svg', {
      viewBox: '0 0 960 640',
      class: 'ai-overlay',
      'aria-hidden': true,
      fill: 'none',
      stroke: blue
    });
    const horizontal = box(stage, 'ai-ruler ai-horizontal'),
      vertical = box(stage, 'ai-ruler ai-vertical');
    const groups = [];
    let guide;
    let mode = 'direct',
      point = 3,
      pen = false,
      dragging = null,
      show = false,
      tab = 'Properties',
      ratio = 1,
      panKey = false;
    const palette = [
      ink,
      '#ffffff',
      '#ee382c',
      orange,
      gold,
      '#67b978',
      '#009a9c',
      '#3078dd',
      '#643fae',
      '#ee6095'
    ];
    function decorate(g, o, index) {
      const id = 'ai-wing-' + index;
      const clip = svg(g, 'clipPath', { id });
      svg(clip, 'path', { d: curve(o.points, true) });
      const mask = svg(g, 'g', { 'clip-path': 'url(#' + id + ')', 'pointer-events': 'none' });
      const part = svg(mask, 'g', {
        transform: o.flip ? 'translate(' + o.bw + ' 0) scale(-1 1)' : 'translate(0 0)'
      });
      function spot(x, y, r, fill = ivory) {
        svg(part, 'circle', { cx: x, cy: y, r, fill });
      }
      const vein = (d, w = 5) => path(part, d, 'none', ink, w);
      if (o.pattern === 'Forewing') {
        path(part, 'M0 197Q113 68 242 45L236 73Q126 97 0 197M9 204Q140 177 273 158L247 184Z', gold);
        path(
          part,
          'M-20 219Q66 207 168 214Q259 206 267 159L205 158Q242 122 168 105L252 67Q273 42 205 38L306 -27H400V260L92 304Z',
          ink
        );
        path(part, 'M140 158Q257 112 276 141Q284 170 140 158', gold);
        path(part, 'M156 110Q226 63 240 87Q250 102 156 110', ivory);
        path(part, 'M0 206Q151 242 216 210Q203 244 114 237Z', '#ed4923');
        for (const d of [
          'M-5 205Q130 90 287 32',
          'M0 198Q86 157 140 157Q215 159 253 100',
          'M11 197Q143 198 272 157',
          'M139 156Q129 104 110 84',
          'M144 157L210 76',
          'M11 198Q130 213 190 251',
          'M90 171Q147 201 226 208',
          'M35 194Q167 115 169 101'
        ])
          vein(d);
        for (let i = 0; i < 12; i++) {
          const a = i * 0.134;
          spot(308 - 154 * (1 - Math.cos(a)), 42 + 199 * Math.sin(a), i % 3 === 0 ? 6 : 4.2);
          if (i < 9) spot(325 - 150 * (1 - Math.cos(a)), 38 + 215 * Math.sin(a), 2.7);
        }
        for (const [x, y, r] of [
          [272, 55, 10],
          [283, 80, 7],
          [259, 96, 11],
          [286, 114, 5],
          [251, 119, 5],
          [212, 49, 5]
        ])
          spot(x, y, r);
        path(part, 'M5 191Q26 136 85 83Q30 165 52 160L8 205Z', ink);
      } else {
        path(part, 'M0 0Q123 30 216 111Q224 175 130 186Q52 155 0 0', orange);
        path(part, 'M-20 2Q40 140 116 168Q180 191 202 116L206 85L159 45L260 32V258H-30Z', ink);
        for (const d of [
          'M0 0Q66 115 106 190',
          'M0 0Q130 93 157 183',
          'M14 23Q141 52 206 146',
          'M47 42Q103 68 235 87',
          'M85 86Q102 102 137 91'
        ])
          vein(d, 6);
        for (let i = 0; i < 9; i++) {
          const a = i * 0.27;
          spot(43 + i * 22, 133 + 61 * Math.sin(a), i % 2 ? 4 : 6);
          spot(58 + i * 20, 139 + 66 * Math.sin(a), 2.5);
        }
        spot(184, 133, 23, ink);
        spot(184, 133, 15, '#74c9d2');
        spot(184, 133, 9, ink);
        spot(187, 130, 3);
      }
    }
    function paintLayer(g, o, i) {
      g.replaceChildren();
      g.setAttribute(
        'transform',
        'translate(' +
          (o.x + o.w / 2) +
          ' ' +
          (o.y + o.h / 2) +
          ') rotate(' +
          o.angle +
          ') scale(' +
          o.w / o.bw +
          ' ' +
          o.h / o.bh +
          ') translate(' +
          -o.bw / 2 +
          ' ' +
          -o.bh / 2 +
          ')'
      );
      g.setAttribute('opacity', o.opacity / 100);
      g.style.display = o.off ? 'none' : '';
      g.style.pointerEvents = o.locked ? 'none' : '';
      const style = { fill: o.fill, stroke: o.stroke, 'stroke-width': o.weight };
      if (o.type === 'plate') {
        svg(g, 'rect', { width: 960, height: 640, ...style });
        for (const n of [20, 26])
          svg(g, 'rect', {
            x: n,
            y: n,
            width: 960 - 2 * n,
            height: 640 - 2 * n,
            stroke: ink,
            'stroke-width': n === 20 ? 2 : 1
          });
        for (const [x, y, label, align] of [
          [52, 72, 'LEPIDOPTERA', 'start'],
          [908, 72, 'PLATE 04', 'end'],
          [52, 584, 'DANAUS PLEXIPPUS', 'start'],
          [908, 584, 'NORTH AMERICA', 'end']
        ]) {
          svg(
            g,
            'text',
            {
              x,
              y,
              'font-size': 17,
              'font-family': 'Arial',
              'letter-spacing': 3,
              fill: ink,
              'text-anchor': align
            },
            label
          );
        }
        for (const x of [82, 878]) {
          path(g, 'M' + x + ' 272q0 36 23 40q-23 4 -23 40q0 -36 -23 -40q23 -4 23 -40Z', ink);
          path(g, 'M' + x + ' 234v26m0 105v26', 'none', ink, 1.5);
        }
      } else if (o.type === 'body') {
        for (const d of ['M24 24Q15 -40 -55 -83', 'M28 24Q37 -40 107 -83']) path(g, d, 'none', o.fill, 5);
        for (const x of [-55, 107]) svg(g, 'circle', { cx: x, cy: -83, r: 6, fill: o.fill });
        svg(g, 'ellipse', { cx: 26, cy: 114, rx: 18, ry: 109, ...style });
        svg(g, 'circle', { cx: 26, cy: 19, r: 19, ...style });
        for (let k = 0; k < 8; k++) path(g, 'M17 ' + (81 + k * 14) + 'q9 6 18 0', 'none', ivory, 2);
      } else if (o.type === 'path') {
        path(g, curve(o.points, o.closed), o.closed ? o.fill : 'none', o.stroke, o.weight);
        if (o.pattern) decorate(g, o, i);
      } else if (o.type === 'rect') svg(g, 'rect', { width: o.bw, height: o.bh, ...style });
      else if (o.type === 'ellipse')
        svg(g, 'ellipse', { cx: o.bw / 2, cy: o.bh / 2, rx: o.bw / 2, ry: o.bh / 2, ...style });
      else
        svg(
          g,
          'text',
          {
            x: o.bw / 2,
            y: o.bh * 0.8,
            'text-anchor': 'middle',
            'font-family': o.font,
            'font-size': o.bh * 0.96,
            ...style
          },
          o.text
        );
    }
    function render() {
      art.replaceChildren();
      groups.length = 0;
      s.doc.items.forEach((o, i) => {
        const group = svg(art, 'g', { 'data-item': i });
        groups.push(group);
        paintLayer(group, o, i);
      });
      handles();
    }
    function handle(x, y, attr, circle = false, active = false) {
      const r = 3.6 / ratio,
        style = { ...attr, stroke: blue, 'stroke-width': 1 / ratio, fill: active ? blue : '#fff' };
      if (circle) svg(overlay, 'circle', { cx: x, cy: y, r, ...style });
      else svg(overlay, 'rect', { x: x - r, y: y - r, width: r * 2, height: r * 2, ...style });
    }
    function handles() {
      overlay.replaceChildren();
      guide = null;
      const o = selected();
      if (!o || o.locked || o.off || show || mode === 'hand') return;
      const g = groups[s.doc.selected],
        matrix = g.transform.baseVal.consolidate().matrix;
      const toBoard = (x, y) => new DOMPoint(x, y).matrixTransform(matrix);
      if (o.points && (mode === 'direct' || pen)) {
        svg(overlay, 'path', {
          d: curve(o.points, o.closed),
          transform: g.getAttribute('transform'),
          'stroke-width': 1.2,
          'vector-effect': 'non-scaling-stroke'
        });
        if (pen) guide = svg(overlay, 'path', { 'stroke-width': 1.1, 'vector-effect': 'non-scaling-stroke' });
        o.points.forEach((p, i) => {
          const a = toBoard(p[0], p[1]);
          if (point === i)
            for (const k of [2, 4]) {
              if (p[k] === p[0] && p[k + 1] === p[1]) continue;
              const h = toBoard(p[k], p[k + 1]);
              svg(overlay, 'line', { x1: a.x, y1: a.y, x2: h.x, y2: h.y, 'stroke-width': 1 / ratio });
              handle(h.x, h.y, { 'data-grip': k, 'data-point': i }, true, true);
            }
          handle(a.x, a.y, { 'data-point': i }, false, i === point);
        });
      } else {
        svg(overlay, 'rect', {
          width: o.bw,
          height: o.bh,
          transform: g.getAttribute('transform'),
          'stroke-width': 1,
          'vector-effect': 'non-scaling-stroke'
        });
        for (const a of [-1, 0, 1])
          for (const b of [-1, 0, 1]) {
            if (!a && !b) continue;
            const p = toBoard(((a + 1) * o.bw) / 2, ((b + 1) * o.bh) / 2);
            handle(p.x, p.y, { 'data-scale': [a, b].join(',') });
          }
      }
    }
    function fit() {
      const w = stage.clientWidth,
        h = stage.clientHeight;
      if (!w || !h) return;
      const inset = show ? 8 : winCtx.expanded ? 58 : 43;
      ratio = Math.max(0.04, Math.min((w - inset) / 960, (h - inset) / 640)) * (show ? 1 : s.zoom);
      sheet.style.width = 960 * ratio + 'px';
      sheet.style.height = 640 * ratio + 'px';
      sheet.style.left = w / 2 + (show ? 0 : s.dx) + 'px';
      sheet.style.top = h / 2 + (show ? 0 : s.dy) + (show ? 0 : winCtx.expanded ? 10 : 5) + 'px';
      scale.textContent = Math.round(ratio * 100) + '%';
      if (!show && winCtx.expanded) {
        for (const [n, side] of [
          [horizontal, 'left'],
          [vertical, 'top']
        ]) {
          const vert = side === 'top';
          n.replaceChildren();
          const gap = ratio < 0.25 ? 500 : ratio < 0.5 ? 200 : ratio < 1 ? 100 : ratio < 2 ? 50 : 20;
          const origin = (vert ? h / 2 + s.dy + 10 : w / 2 + s.dx) - ratio * (vert ? 320 : 480);
          const step = gap * ratio;
          n.style.setProperty('--tick', step / 10 + 'px');
          n.style.setProperty('--origin', origin + 'px');
          for (let i = Math.ceil((14 - origin) / step); i * step + origin < (vert ? h : w); i++) {
            const tick = box(n, '', String(i * gap));
            tick.style[side] = origin + i * step + 'px';
          }
        }
      }
      handles();
    }
    const icons = {
      swap: 'M3 8h18l-5-5M21 16H3l5 5',
      alignX: 'M12 2v20M3 6h18v4H3zM6 14h12v4H6z',
      alignY: 'M2 12h20M6 3v18h4V3zM14 6v12h4V6z',
      direct: 'M5 2L19 14l-7 .5L8 21Z',
      pen: 'M3 3l15 5 2 8-4 4-8-2zM3 3l8 8M15 20l5-5M9 11a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
      redo: 'M16 4l5 5-5 5M21 9H9a5 5 0 0 0 0 10h4',
      trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
      duplicate: 'M9 9h12v12H9zM15 6V3H3v12h3',
      download: 'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',
      lock: 'M5 10h14v11H5zM8 10V6a4 4 0 0 1 8 0v4',
      up: 'M5 15l7-7 7 7',
      picker: 'M15 6l4-4 3 3-4 4m-6-4 7 7M14 7 4 17l-1 4 4-1L17 10',
      reset: 'M5 4v6h6M5 10a8 8 0 1 1 0 6',
      outline: 'M3 3h18v18H3zM3 21 21 3'
    };
    function control(p, name, fn, icon = '', text = '', cls = '') {
      const b = button(p, name, fn, icons[icon] ? '' : icon, text, cls);
      if (icons[icon]) {
        const g = svg(null, 'svg', { viewBox: '0 0 24 24', 'aria-hidden': true });
        path(g, icons[icon], 'none', 'currentColor', 1.7);
        b.prepend(g);
      }
      b.title = name;
      return b;
    }
    function save() {
      return JSON.stringify({ doc: s.doc, pen, point });
    }
    // Only record a field when its value changes. Focusing a field should
    // leave the redo stack intact.
    function watchField(input) {
      let changed = false;
      input.onfocus = () => {
        changed = false;
      };
      input.addEventListener(
        'input',
        () => {
          if (!changed) snapshot();
          changed = true;
        },
        true
      );
    }
    function snapshot() {
      s.past.push(save());
      if (s.past.length > 40) s.past.shift();
      s.future.length = 0;
      undo.disabled = false;
      redo.disabled = true;
    }
    function history(back) {
      const from = back ? s.past : s.future,
        to = back ? s.future : s.past;
      if (!from.length) return;
      to.push(save());
      const state = JSON.parse(from.pop());
      s.doc = state.doc;
      dragging = null;
      pen = state.pen;
      point = state.point;
      refresh();
      if (pen) choose('pen');
      wrap.focus({ preventScroll: true });
    }
    function edit(fn) {
      snapshot();
      fn();
      refresh();
    }
    function updateLayer() {
      const o = selected();
      if (o) paintLayer(groups[s.doc.selected], o, s.doc.selected);
      handles();
      for (const n of wrap.querySelectorAll('[data-attr]'))
        if (o && n !== document.activeElement) n.value = round(o[n.dataset.attr]);
    }
    function change(name, value) {
      const o = selected();
      if (!o || o.locked || (pen && ['x', 'y', 'w', 'h', 'angle'].includes(name))) return;
      o[name] = value;
      updateLayer();
    }
    function choose(key) {
      if (pen && key !== 'pen') finishPen(false);
      mode = key;
      for (const [id, b] of Object.entries(tools)) press(b, id === key);
      stage.dataset.mode = mode;
      status.textContent = tools[key].title.split(' (')[0];
      handles();
    }
    const undo = control(controls, 'Undo', () => history(true), 'undo');
    const redo = control(controls, 'Redo', () => history(false), 'redo');
    const present = control(controls, 'Present design', () => preview(!show), 'play');
    control(
      controls,
      'Export SVG',
      () => {
        if (pen) finishPen(false);
        const clean = art.cloneNode(true);
        clean.removeAttribute('aria-label');
        for (const n of clean.querySelectorAll('[data-item]')) {
          if (n.style.display === 'none') n.remove();
          else {
            n.removeAttribute('data-item');
            n.removeAttribute('style');
          }
        }
        const blob = new Blob([new XMLSerializer().serializeToString(clean)], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const link = el('a');
        link.href = url;
        link.download = 'Monarch.svg';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      },
      'download'
    );
    function preview(on) {
      if (pen) finishPen(false);
      show = on;
      wrap.classList.toggle('preview', show);
      present.innerHTML = ico(show ? 'close' : 'play');
      present.setAttribute('aria-label', (present.title = show ? 'Exit presentation' : 'Present design'));
      fit();
    }
    const tools = {};
    for (const [id, label, icon] of [
      ['move', 'Selection (V)', 'move'],
      ['direct', 'Direct Selection (A)', 'direct'],
      ['pen', 'Pen (P)', 'pen'],
      ['type', 'Add text', 'type'],
      ['rect', 'Rectangle (M)', 'rect'],
      ['ellipse', 'Ellipse (L)', 'circle'],
      ['picker', 'Eyedropper (I)', 'picker'],
      ['hand', 'Hand (H)', 'hand']
    ])
      tools[id] = control(
        rail,
        label,
        () => {
          if (id === 'type') {
            choose('move');
            edit(() => {
              s.doc.items.push(item('Text', 'type', 330, 274, 300, 86, ink, { text: 'Text', font: 'Arial' }));
              s.doc.selected = s.doc.items.length - 1;
            });
            editText();
          } else choose(id);
        },
        icon,
        '',
        'ai-' + id
      );
    const colors = box(rail, 'ai-paints');
    function colorPicker(p, key) {
      const n = field(p, key === 'fill' ? 'Fill color' : 'Stroke color', ink, (v) => change(key, v), 'color');
      watchField(n);
      n.title = n.getAttribute('aria-label');
      n.className = 'ai-' + key;
      n.onchange = () => refresh();
      return n;
    }
    const stroke = colorPicker(colors, 'stroke'),
      fill = colorPicker(colors, 'fill');
    const selectionName = box(options, 'ai-selected');
    const paintButtons = [fill, stroke].map((input) => {
      const b = control(
        options,
        'Choose ' + input.title.toLowerCase(),
        () => input.click(),
        '',
        '',
        'ai-color'
      );
      b.append(el('span'));
      return b;
    });
    const swap = control(
      options,
      'Swap fill and stroke',
      () =>
        edit(() => {
          const a = selected();
          [a.fill, a.stroke] = [a.stroke, a.fill];
          if (!a.weight) a.weight = 2;
        }),
      'swap'
    );
    function number(p, key, label, min, max, short = label) {
      const pair = el('label', 'ai-num', short);
      p.append(pair);
      const input = field(
        pair,
        label,
        0,
        (v) => {
          if (v !== '') change(key, clamp(+v, min, max));
        },
        'number',
        min,
        max
      );
      input.dataset.attr = key;
      watchField(input);
      input.onblur = () => {
        if (selected()) input.value = round(selected()[key]);
      };
      return input;
    }
    const weight = number(options, 'weight', 'Stroke width', 0, 64, 'Stroke');
    const alpha = number(options, 'opacity', 'Opacity', 0, 100);
    const outline = control(
      options,
      'Outline view',
      () => {
        wrap.classList.toggle('outline');
        press(outline, wrap.classList.contains('outline'));
      },
      'outline'
    );
    const reset = control(
      options,
      'Reset artwork',
      () => {
        if (pen) finishPen(false);
        edit(() => {
          s.doc = makeDocument();
          point = 3;
        });
        magnify(0);
        choose('direct');
      },
      'reset'
    );
    const sideButton = control(
      options,
      'Properties panel',
      () => {
        wrap.classList.toggle('collapsed');
        press(sideButton, !wrap.classList.contains('collapsed'));
      },
      'right'
    );
    press(sideButton, true);
    function magnify(f) {
      s.zoom = f ? clamp(s.zoom * f, 0.35, 5) : 1;
      if (!f) s.dx = s.dy = 0;
      fit();
    }
    control(foot, 'Zoom out', () => magnify(0.8), 'minus');
    const scale = control(foot, 'Fit artboard', () => magnify(0), '', '100%');
    control(foot, 'Zoom in', () => magnify(1.25), 'plus');
    box(foot, 'ai-info', '01   /   01');
    const status = box(foot, 'ai-tool-name');
    box(foot, 'ai-info', 'RGB Preview');
    const pages = ['Properties', 'Layers'];
    const selectors = pages.map((k) => control(tabs, k, () => setTab(k), '', k));
    function setTab(key) {
      tab = key;
      wrap.dataset.tab = key;
      selectors.forEach((b, i) => press(b, pages[i] === key));
    }
    function select(i) {
      if (pen) finishPen(false);
      s.doc.selected = i;
      point = -1;
      refresh();
    }
    function alterLayer(kind) {
      if (pen) {
        finishPen(false);
        return;
      }
      const a = selected(),
        i = s.doc.selected,
        items = s.doc.items;
      if (!a || a.locked) return;
      edit(() => {
        if (kind === 'delete') {
          items.splice(i, 1);
          s.doc.selected = Math.min(i, items.length - 1);
        } else if (kind === 'copy') {
          const copy = structuredClone(a);
          copy.name += ' copy';
          copy.x += 18;
          copy.y += 18;
          items.splice(i + 1, 0, copy);
          s.doc.selected++;
        } else {
          const target = i + kind;
          [items[target], items[i]] = [a, items[target]];
          s.doc.selected = target;
        }
      });
    }
    function refresh() {
      // Rebuilding a swatch or layer row removes the focused button.
      // Keep keyboard shortcuts inside the active editor.
      if (sidebar.contains(document.activeElement) && !tabs.contains(document.activeElement))
        wrap.focus({ preventScroll: true });
      render();
      const a = selected(),
        disabled = !a || a.locked;
      selectionName.textContent = a?.name || 'No selection';
      selectionName.title = selectionName.textContent;
      for (const n of [stroke, fill, weight, alpha, swap, ...paintButtons]) n.disabled = disabled;
      paintButtons[0].firstChild.style.backgroundColor = a?.fill || ivory;
      paintButtons[1].firstChild.style.borderColor = a?.stroke || ink;
      stroke.value = a?.stroke || ink;
      fill.value = a?.fill || ivory;
      weight.value = a?.weight || 0;
      alpha.value = a?.opacity ?? 100;
      undo.disabled = !s.past.length;
      redo.disabled = !s.future.length;
      properties.replaceChildren();
      if (!a) box(properties, 'ai-sub', 'No selection');
      else if (a.locked) box(properties, 'ai-sub', 'Layer locked');
      else {
        if (a.type === 'type') {
          const r = box(properties, 'ai-text');
          const n = field(r, 'Edit text', a.text, (v) => change('text', v));
          watchField(n);
          n.maxLength = 40;
          const font = el('select');
          font.setAttribute('aria-label', 'Font family');
          for (const name of ['Georgia', 'Arial', 'Helvetica Neue', 'Menlo'])
            font.append(el('option', '', name));
          font.value = a.font;
          font.onchange = () => {
            snapshot();
            change('font', font.value);
          };
          r.append(font);
        }
        box(properties, 'ai-sub', 'Transform');
        const grid = box(properties, 'ai-grid');
        for (const [key, label, min, max] of [
          ['x', 'X', -2000, 2000],
          ['y', 'Y', -2000, 2000],
          ['w', 'W', 1, 3000],
          ['h', 'H', 1, 3000],
          ['angle', 'Rotation', -360, 360]
        ]) {
          const n = number(grid, key, label, min, max, key === 'angle' ? '°' : label);
          n.value = round(a[key]);
          n.disabled = pen;
        }
        const align = box(grid, 'ai-align');
        for (const key of ['x', 'y'])
          control(
            align,
            'Center ' + key.toUpperCase(),
            () =>
              edit(() => {
                a[key] = key === 'x' ? (960 - a.w) / 2 : (640 - a.h) / 2;
              }),
            key === 'x' ? 'alignX' : 'alignY'
          );
        if (pen) for (const b of align.children) b.disabled = true;
        box(properties, 'ai-sub', 'Swatches');
        const swatches = box(properties, 'ai-swatches');
        for (const col of palette) {
          const b = control(swatches, 'Apply ' + col, () =>
            edit(() => {
              if (a.closed) a.fill = col;
              else a.stroke = col;
            })
          );
          b.style.backgroundColor = col;
          press(b, (a.closed ? a.fill : a.stroke).toLowerCase() === col.toLowerCase());
        }
      }
      const scroll = layers.querySelector('.ai-stack')?.scrollTop || 0;
      layers.replaceChildren();
      box(layers, 'ai-sub', 'Layers');
      const list = box(layers, 'ai-stack');
      for (let i = s.doc.items.length - 1; i >= 0; i--) {
        const obj = s.doc.items[i],
          row = box(list, 'ai-row');
        row.classList.toggle('selected', s.doc.selected === i);
        const eye = control(
          row,
          (obj.off ? 'Show ' : 'Hide ') + obj.name,
          () => edit(() => (obj.off = !obj.off)),
          'eye'
        );
        eye.style.opacity = obj.off ? 0.28 : 1;
        const lock = control(
          row,
          (obj.locked ? 'Unlock ' : 'Lock ') + obj.name,
          () => edit(() => (obj.locked = !obj.locked)),
          'lock'
        );
        if (pen && s.doc.selected === i) eye.disabled = lock.disabled = true;
        lock.style.opacity = obj.locked ? 1 : 0.3;
        const b = control(row, 'Select ' + obj.name, () => select(i), '', obj.name, 'ai-layer');
        b.style.setProperty('--chip', obj.fill);
        if (s.doc.selected === i) b.setAttribute('aria-current', 'true');
      }
      const buttons = box(layers, 'ai-actions');
      for (const [id, label, icon] of [
        [1, 'Bring forward', 'up'],
        [-1, 'Send backward', 'down'],
        ['copy', 'Duplicate', 'duplicate'],
        ['delete', 'Delete', 'trash']
      ]) {
        const b = control(buttons, label, () => alterLayer(id), icon);
        b.disabled =
          disabled ||
          pen ||
          (id === 1 && s.doc.selected === s.doc.items.length - 1) ||
          (id === -1 && !s.doc.selected);
      }
      setTab(tab);
      list.scrollTop = scroll;
    }
    function finishPen(close) {
      if (!pen) return;
      pen = false;
      const a = selected();
      if (a?.points) {
        if (a.points.length < 2) {
          s.doc.items.splice(s.doc.selected, 1);
          s.doc.selected = s.doc.items.length - 1;
        } else {
          a.closed = close;
          paintLayer(groups[s.doc.selected], a, s.doc.selected);
          const rect = groups[s.doc.selected].getBBox();
          a.x = rect.x;
          a.y = rect.y;
          a.w = a.bw = Math.max(1, rect.width);
          a.h = a.bh = Math.max(1, rect.height);
          a.points = a.points.map((p) => p.map((v, i) => v - (i % 2 ? a.y : a.x)));
        }
      }
      refresh();
    }
    function coords(e) {
      const rect = art.getBoundingClientRect();
      return { x: (960 * (e.clientX - rect.x)) / rect.width, y: (640 * (e.clientY - rect.y)) / rect.height };
    }
    const local = (a, x, y) => {
      const r = (a.angle * Math.PI) / 180;
      return { x: x * cos(r) + y * sin(r), y: y * cos(r) - x * sin(r) };
    };
    stage.onpointerdown = (e) => {
      if (e.button !== 0 || show || dragging) return;
      e.preventDefault();
      wrap.focus({ preventScroll: true });
      const p = coords(e),
        grip = e.target.dataset,
        index = e.target.closest('[data-item]')?.dataset.item;
      const d = { ...p, id: e.pointerId, kind: 'move' };
      if (panKey || mode === 'hand')
        Object.assign(d, { kind: 'pan', x: e.clientX, y: e.clientY, dx: s.dx, dy: s.dy });
      else if (mode === 'picker') {
        if (index != null && selected() && !selected().locked)
          edit(() => {
            const a = selected();
            a[a.closed ? 'fill' : 'stroke'] = s.doc.items[index].fill;
          });
        return;
      } else if (mode === 'pen') {
        if (pen && grip.point === '0' && selected().points.length >= 3) {
          snapshot();
          finishPen(true);
          choose('direct');
          return;
        }
        if (
          pen &&
          selected().points.length > 1 &&
          Math.hypot(p.x - selected().points.at(-1)[0], p.y - selected().points.at(-1)[1]) * ratio < 2
        )
          return;
        snapshot();
        if (!pen) {
          s.doc.items.push(
            item('Path', 'path', 0, 0, 960, 640, orange, { points: [], weight: 5, closed: false })
          );
          s.doc.selected = s.doc.items.length - 1;
          pen = true;
        }
        point = selected().points.push(anchor(p.x, p.y)) - 1;
        d.kind = 'pen';
        refresh();
      } else if (mode === 'ellipse' || mode === 'rect') {
        snapshot();
        s.doc.items.push(
          item(mode === 'ellipse' ? 'Ellipse' : 'Rectangle', mode, p.x, p.y, 100, 100, fill.value)
        );
        s.doc.selected = s.doc.items.length - 1;
        d.kind = 'new';
        refresh();
      } else if (grip.point !== undefined) {
        point = +grip.point;
        d.kind = 'knot';
        d.k = +grip.grip || 0;
        handles();
      } else if (grip.scale) {
        d.kind = 'scale';
        d.axes = grip.scale.split(',').map(Number);
      } else {
        if (index == null || s.doc.items[index].locked) {
          select(-1);
          return;
        }
        if (+index !== s.doc.selected) select(+index);
      }
      d.original = structuredClone(selected());
      dragging = d;
      stage.setPointerCapture(e.pointerId);
    };
    stage.onpointermove = (e) => {
      const d = dragging;
      if (!d && guide) {
        // Trace the next segment as the Pen moves between anchors.
        const p = coords(e),
          a = selected().points;
        const target = e.target.dataset.point === '0' && a.length >= 3 ? a[0] : anchor(p.x, p.y);
        guide.setAttribute('d', curve([a[a.length - 1], target], false));
        return;
      }
      if (d?.id !== e.pointerId) return;
      if (d.kind === 'pan') {
        const xLimit = stage.clientWidth / 2 + 480 * ratio - 40,
          yLimit = stage.clientHeight / 2 + 320 * ratio - 40;
        s.dx = clamp(d.dx + e.clientX - d.x, -xLimit, xLimit);
        s.dy = clamp(d.dy + e.clientY - d.y, -yLimit, yLimit);
        fit();
        return;
      }
      const p = coords(e),
        a = selected(),
        o = d.original;
      if (!a || !o || o.locked) return;
      let x = p.x - d.x,
        y = p.y - d.y;
      if (!d.moved) {
        if (Math.hypot(x, y) * ratio < 1) return;
        if (!['new', 'pen'].includes(d.kind)) snapshot();
        d.moved = true;
      }
      if (d.kind === 'new') {
        if (e.shiftKey) y = Math.sign(y || 1) * Math.abs(x);
        a.x = Math.min(d.x, d.x + x);
        a.y = Math.min(d.y, d.y + y);
        a.w = Math.max(1, Math.abs(x));
        a.h = Math.max(1, Math.abs(y));
      } else if (d.kind === 'move') {
        a.x = round(o.x + x);
        a.y = round(o.y + y);
      } else if (d.kind === 'scale') {
        const [sx, sy] = d.axes,
          delta = local(o, x, y);
        a.w = clamp(o.w + sx * delta.x, 1, 3000);
        a.h = clamp(o.h + sy * delta.y, 1, 3000);
        if (e.shiftKey && sx && sy) a.h = (a.w * o.h) / o.w;
        const dw = a.w - o.w,
          dh = a.h - o.h;
        const offset = local({ angle: -o.angle }, (dw * sx) / 2, (dh * sy) / 2);
        a.x = o.x + offset.x - dw / 2;
        a.y = o.y + offset.y - dh / 2;
      } else if (d.kind === 'pen') {
        a.points[point] = [d.x, d.y, d.x - x, d.y - y, d.x + x, d.y + y];
      } else {
        const delta = local(o, x, y);
        a.points[point] = o.points[point].map((v, k) =>
          !d.k || k === d.k || k === d.k + 1
            ? v + (k % 2 ? (delta.y * o.bh) / o.h : (delta.x * o.bw) / o.w)
            : v
        );
      }
      updateLayer();
    };
    function endDrag(e) {
      if (dragging?.id !== e.pointerId) return;
      const kind = dragging.kind;
      dragging = null;
      if (kind === 'new') {
        choose('move');
        refresh();
      }
    }
    stage.onpointerleave = () => guide?.removeAttribute('d');
    stage.onpointerup = endDrag;
    stage.onlostpointercapture = endDrag;
    function editText() {
      setTab('Properties');
      wrap.classList.remove('collapsed');
      press(sideButton, true);
      properties.querySelector('[aria-label="Edit text"]').select();
    }
    stage.ondblclick = (e) => {
      if (pen) {
        finishPen(false);
        choose('direct');
      } else if (!show && e.target.closest('[data-item]')) {
        if (selected()?.type === 'type' && !selected().locked) editText();
        else choose('direct');
      }
    };
    stage.onwheel = (e) => {
      if (show || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      magnify(Math.exp(-e.deltaY * 0.008));
    };
    setEsc(() => {
      if (show) {
        preview(false);
        return true;
      }
      if (pen) {
        dragging = null;
        finishPen(false);
        choose('direct');
        return true;
      }
      return false;
    });
    function keys(e) {
      if (show || dragging || e.target.closest('input,select,textarea') || e.altKey) return;
      const k = e.key.toLowerCase(),
        command = e.metaKey || e.ctrlKey;
      if (command) {
        if (k === 'z') {
          e.preventDefault();
          history(!e.shiftKey);
        }
        if (k === '0') {
          e.preventDefault();
          magnify(0);
        }
        return;
      }
      if (k === ' ' && !e.target.closest('button')) {
        panKey = true;
        e.preventDefault();
        return;
      }
      if (k === 'enter' && pen) {
        finishPen(false);
        choose('direct');
        e.preventDefault();
        return;
      }
      const shortcut = {
        v: 'move',
        a: 'direct',
        p: 'pen',
        m: 'rect',
        l: 'ellipse',
        h: 'hand',
        t: 'type',
        i: 'picker'
      }[k];
      if (shortcut && !e.repeat) {
        e.preventDefault();
        tools[shortcut].click();
        return;
      }
      if (!selected() || selected().locked) return;
      if (k === 'delete' || k === 'backspace') {
        e.preventDefault();
        pen = false;
        alterLayer('delete');
      }
      if (!pen && k.startsWith('arrow')) {
        e.preventDefault();
        if (!e.repeat) snapshot();
        const n = e.shiftKey ? 10 : 1;
        selected().x += n * ((k === 'arrowright') - (k === 'arrowleft'));
        selected().y += n * ((k === 'arrowdown') - (k === 'arrowup'));
        updateLayer();
      }
    }
    function release(e) {
      if (e.key === ' ' || e.type === 'blur') panKey = false;
    }
    panel.addEventListener('keydown', keys);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', release);
    const observer = new ResizeObserver(fit);
    observer.observe(stage);
    refresh();
    choose(mode);
    fit();
    wrap.focus({ preventScroll: true });
    setCleanup(() => {
      dragging = null;
      if (pen) finishPen(false);
      observer.disconnect();
      panel.removeEventListener('keydown', keys);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', release);
    });
  }

  function launch(win) {
    win.cleanup();
    win.cleanup = noop;
    win.esc = null;
    const b = win.appBtn;
    const tool = win.tool;
    win.panel.dataset.app = tool;
    win.panel.setAttribute('aria-label', b.getAttribute('aria-label') + ' window');
    win.title.replaceChildren();
    const logo = b.querySelector('img').cloneNode();
    logo.className = 'logo';
    logo.alt = '';
    win.title.append(logo, symbols[tool]);
    win.viewer.hidden = false;
    win.viewer.classList.remove('present');
    win.viewer.replaceChildren();
    win.controls.replaceChildren();
    const ctx = {
      panel: win.panel,
      viewer: win.viewer,
      controls: win.controls,
      title: win.title,
      appBtn: win.appBtn,
      get expanded() {
        return win.expanded;
      },
      setCleanup(fn) {
        win.cleanup = fn || noop;
      },
      setEsc(fn) {
        win.esc = fn || null;
      }
    };
    if (tool === 'illustrator') illustrator(ctx);
    else if (tool === 'figma') figma(ctx);
    else other(tool, ctx);
  }
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeWin && !activeWin.minimized && !activeWin.closing) {
      e.preventDefault();
      if (activeWin.esc?.()) return;
      if (activeWin.expanded) {
        resizeWindow(activeWin, false);
        activeWin.zoomBtn.focus({ preventScroll: true });
      } else closeWindow(activeWin);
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
  // Blue Hour is rendered once at document resolution. The editor retains
  // separate pixel sources so the landscape can be recomposed without downloads.
  function blueHour() {
    const random = seed(7242),
      images = {};
    function layer(name) {
      images[name] = surface(1200, 800);
      return images[name].getContext('2d', { willReadFrequently: true });
    }
    function glow(c, x, y, r, color) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'transparent');
      disk(c, x, y, r, g);
    }
    // Midpoint displacement makes different silhouettes for each ridge.
    function contour(a, b, roughness) {
      const heights = [a];
      function split(y, z, r, n) {
        if (!n) {
          heights.push(z);
          return;
        }
        const m = (y + z) / 2 + (random() - 0.5) * r;
        split(y, m, r * 0.59, n - 1);
        split(m, z, r * 0.59, n - 1);
      }
      split(a, b, roughness, 11);
      return heights;
    }
    const sky = layer('Sky');
    paintRect(
      sky,
      0,
      0,
      1200,
      800,
      gradient(sky, 0, 0, 0, 540, '#192d69', '#655da2', '#d584ab', '#ffab8a', '#ffdc9a')
    );
    glow(sky, 410, 420, 490, '#ffb0479c');
    for (let i = 0; i < 440; i++) disk(sky, 1200 * random(), 300 * random(), random() * 1.65, '#fff9');
    for (let i = 0; i < 84; i++) {
      const x = random() * 1500 - 200,
        y = 100 + random() * 300;
      sky.fillStyle = i % 2 ? '#ffd1ba29' : '#763f8b19';
      sky.beginPath();
      sky.ellipse(x, y, random() * 235, random() * 5, -0.074, 0, tau);
      sky.fill();
    }
    const moon = layer('Moon');
    glow(moon, 411, 274, 252, '#ffdf9677');
    disk(moon, 411, 274, 139, gradient(moon, 0, 135, 0, 413, '#fffde9', '#ffefa9', '#ffbe80'));
    moon.clip();
    for (let i = 0; i < 470; i++) {
      const x = 411 + random() * 292 - 146,
        y = 274 + random() * 292 - 146;
      if (sin(x * 0.053) + sin(y * 0.062) + sin((x + y) * 0.04) > 0.76)
        disk(moon, x, y, random() * 16, '#e599760c');
    }
    const mountains = layer('Ridges');
    for (const [level, base, offset, top, bottom] of [
      [321, 64, 1, '#af6485', '#ffce99'],
      [379, 80, -1, '#7f5189', '#ffb89c'],
      [433, 72, 2, '#534388', '#ee93a1'],
      [505, 53, 0, '#30316c', '#a487b3'],
      [572, 70, 4, '#192650', '#5969a1']
    ]) {
      const line = contour(0, 0, 125);
      mountains.fillStyle = gradient(mountains, 0, level - 60, 0, level + 137, top, bottom);
      mountains.beginPath();
      mountains.moveTo(0, 800);
      for (let x = 0; x <= 1200; x++) {
        const y = level + base * sin(x * 0.004 + offset) + 22 * cos(x * 0.013 + offset) + line[x];
        mountains.lineTo(x, y - (level >= 505 ? random() * 10 : 0));
      }
      mountains.lineTo(1200, 800);
      mountains.fill();
    }
    const watch = layer('Lookout');
    const navy = '#101939';
    function pine(c, x, y, h, color) {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(x, y - h);
      for (const side of [1, -1]) {
        for (let j = 1; j <= 20; j++) {
          const t = side > 0 ? j / 20 : (21 - j) / 20;
          const dx = h * side * (0.014 + 0.154 * t) * (0.4 + random() * 0.68);
          c.lineTo(x + dx, y - h + t * h * 0.93);
          c.lineTo(x + dx * 0.33, y - h + (t - 0.038 * side) * h * 0.93);
        }
        if (side > 0) {
          c.lineTo(x + h * 0.017, y);
          c.lineTo(x - h * 0.017, y);
        }
      }
      c.fill();
    }
    const hill = contour(740, 513, 105);
    for (let x = 0; x < 1200; x++) {
      const y = hill[Math.round((x / 1200) * 2048)] + 54 * sin(0.005 * x);
      paintRect(watch, x, y, 1.2, 800 - y, navy);
      if (random() < 0.36) pine(watch, x, y + 7, random() * (x > 770 && x < 950 ? 31 : 89), navy);
    }
    watch.translate(852, 340);
    function beam(x, y, X, Y, width = 5) {
      watch.strokeStyle = navy;
      watch.lineWidth = width;
      watch.beginPath();
      watch.moveTo(x, y);
      watch.lineTo(X, Y);
      watch.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const a = 47 + i * 7,
        y = i * 68;
      beam(-a, y, a + 7, y + 68, 4);
      beam(a, y, -a - 7, y + 68, 4);
      beam(-a, y, a, y);
    }
    for (const sign of [-1, 1]) beam(sign * 46, 0, sign * 71, 240, 9);
    beam(0, 3, 0, 208, 5);
    beam(-91, 9, 91, 9, 11);
    beam(-88, -14, 88, -14, 3);
    for (let x = -87; x <= 87; x += 14.5) beam(x, -14, x, 7, 2);
    beam(34, -55, 34, -142, 3);
    beam(19, -118, 49, -118, 2);
    beam(28, -130, 40, -130, 2);
    beam(-37, -52, -37, -97, 4);
    path(watch, 'M-81 -57L-11 -88L79 -61L74 -55H-81Z', navy);
    paintRect(watch, -60, -58, 120, 63, navy);
    paintRect(watch, -55, -53, 110, 34, gradient(watch, 0, -53, 0, -19, '#ff8931', '#ffed8e'));
    for (let x = -38; x < 55; x += 18) beam(x, -55, x, -18, 3);
    glow(watch, -14, -35, 76, '#ff9c4170');
    disk(watch, 34, -142, 3, '#ff7a41');
    glow(watch, 34, -142, 10, '#f44221aa');
    watch.resetTransform();
    for (let j = 0; j < 3; j++)
      for (let x = -15; x <= 1215; x += 7 + random() * 25) {
        const side = Math.pow(Math.abs(x - 600) / 600, 4);
        pine(
          watch,
          x,
          890 - j * 45,
          60 + random() * 95 + side * (300 + random() * 225),
          ['#1a2648', '#101832', '#080f24'][j]
        );
      }
    const birds = layer('Birds');
    for (const [x, y, k] of [
      [487, 253, 1],
      [541, 214, 0.72],
      [578, 239, 0.58],
      [436, 217, 0.81],
      [391, 242, 0.52],
      [618, 196, 0.46],
      [654, 210, 0.3]
    ]) {
      birds.setTransform(k, 0, 0, k, x, y);
      path(birds, 'M-30 -13Q-6 -11 0 0Q12 -12 31 -9Q9 -7 0 6Q-9 -7 -30 -13', navy);
    }
    return images;
  }
  function photoshop(winCtx) {
    const { panel, viewer, controls, setCleanup, setEsc } = winCtx;
    const width = 1200,
      height = 800;
    const base = (name) => ({ name, x: 0, y: 0, opacity: 100, blend: 'source-over', strokes: [] });
    const initial = () => ({
      layers: ['Sky', 'Moon', 'Ridges', 'Lookout', 'Birds'].map((name) => ({ ...base(name), source: name })),
      selected: 1,
      Exposure: 0,
      Contrast: 0,
      Saturation: 0,
      Temperature: 0,
      crop: [0, 0, width, height]
    });
    const state = (sessions.photoshop ??= {
      images: blueHour(),
      doc: initial(),
      past: [],
      future: [],
      ink: '#fff4ce',
      paper: '#162441',
      size: 26,
      flow: 100,
      zoom: 1,
      dx: 0,
      dy: 0
    });
    const current = () => state.doc.layers[state.doc.selected];
    const root = box(viewer, 'ps-editor'),
      options = box(root, 'ps-options'),
      body = box(root, 'ps-body'),
      tools = box(body, 'ps-tools'),
      center = box(body, 'ps-center'),
      tab = box(center, 'ps-document'),
      stage = box(center, 'ps-stage'),
      sheet = box(stage, 'ps-sheet'),
      foot = box(center, 'ps-foot'),
      side = box(body, 'ps-side'),
      panels = box(side, 'ps-tabs'),
      adjustments = box(side, 'ps-adjustments'),
      stack = box(side, 'ps-stack');
    root.tabIndex = -1;
    const canvas = surface(width, height),
      ctx = canvas.getContext('2d', { willReadFrequently: true });
    canvas.setAttribute('aria-label', 'Blue Hour composition');
    sheet.append(canvas);
    const marquee = box(sheet, 'ps-crop'),
      tip = box(stage, 'ps-tip');
    const scratch = surface(width, height),
      sc = scratch.getContext('2d');
    let mode = 'move',
      original = false,
      frame = 0,
      drag = null,
      pan = false,
      ratio = 1,
      crop = null;
    const icons = {
      move: 'M3 8h12M6 5 3 8l3 3m6-6 3 3-3 3M9 2v12m-3-9 3-3 3 3m-6 6 3 3 2-2M12 12l10 4-4 2-2 4Z',
      crop: 'M6 2v16h16M2 6h16v16M10 14 22 2',
      brush: 'M6 14q-4 0-4 7 7 0 8-4l-4-3ZM7 13 19 2q4-1 2 3L11 16Z',
      eraser: 'M2 14 14 2l8 8-11 11H9zM7 9l8 8M10 21h12',
      picker: 'M14 6l4-4 4 4-4 4M12 4l8 8M14 7 4 17l-1 4 4-1L17 10',
      zoom: 'M20 20l-5-5M3 10a7 7 0 1 1 14 0 7 7 0 1 1-14 0M7 10h6m-3-3v6',
      redo: 'M16 4l5 5-5 5M21 9H9a5 5 0 0 0 0 10h4',
      save: 'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',
      trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
      up: 'M5 15l7-7 7 7',
      reset: 'M5 4v6h6M5 10a8 8 0 1 1 0 6'
    };
    function action(p, name, fn, icon = '', label = '', cls = '') {
      const b = button(p, name, fn, icons[icon] ? '' : icon, label, cls);
      if (icons[icon]) {
        b.innerHTML = ico('plus');
        b.querySelector('path').setAttribute('d', icons[icon]);
      }
      b.title = name;
      return b;
    }
    function drop(parent, name, items, value, fn) {
      const n = el('select');
      n.setAttribute('aria-label', name);
      for (const [v, label] of items) {
        const a = el('option', '', label);
        a.value = v;
        n.append(a);
      }
      parent.append(n);
      n.value = value;
      n.onchange = () => fn(n.value);
      return n;
    }
    // History shares immutable strokes between states. No bitmap copies.
    function snapshot() {
      const d = state.doc;
      state.past.push({ ...d, layers: d.layers.map((a) => ({ ...a })) });
      if (state.past.length > 32) state.past.shift();
      state.future.length = 0;
      if (original) {
        original = false;
        fitView();
      } else syncButtons();
    }
    function history(back) {
      const from = back ? state.past : state.future,
        to = back ? state.future : state.past;
      if (!from.length || drag) return;
      to.push(state.doc);
      state.doc = from.pop();
      crop = null;
      original = false;
      refresh();
    }
    function change(fn) {
      snapshot();
      fn();
      refresh();
    }
    function bindEdit(n) {
      let fresh = true;
      n.addEventListener(
        'input',
        () => {
          if (fresh) snapshot();
          fresh = false;
        },
        true
      );
      n.onchange = n.onblur = () => (fresh = true);
      return n;
    }
    const undo = action(controls, 'Undo', () => history(true), 'undo');
    const redo = action(controls, 'Redo', () => history(false), 'redo');
    const compare = action(
      controls,
      'Original',
      () => {
        original = !original;
        crop = null;
        settings();
        fitView();
        schedule();
      },
      'eye'
    );
    action(
      controls,
      'Export PNG',
      () => {
        render();
        canvas.toBlob((blob) => {
          if (!blob) return;
          const link = el('a');
          link.href = URL.createObjectURL(blob);
          link.download = 'Blue Hour.png';
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        });
      },
      'save'
    );
    function syncButtons() {
      undo.disabled = !state.past.length;
      redo.disabled = !state.future.length;
      press(compare, original);
    }
    const buttons = {},
      shortcuts = {};
    for (const [id, key, name] of [
      ['move', 'V', 'Move'],
      ['crop', 'C', 'Crop'],
      ['picker', 'I', 'Eyedropper'],
      ['brush', 'B', 'Brush'],
      ['eraser', 'E', 'Eraser'],
      ['type', 'T', 'Type'],
      ['hand', 'H', 'Hand'],
      ['zoom', 'Z', 'Zoom']
    ]) {
      shortcuts[key.toLowerCase()] = id;
      buttons[id] = action(tools, name + ' (' + key + ')', () => choose(id), id);
    }
    const paints = box(tools, 'ps-paints');
    const color = (key, name) =>
      field(
        paints,
        name,
        state[key],
        (v) => {
          state[key] = v;
        },
        'color'
      );
    const paper = color('paper', 'Background color'),
      ink = color('ink', 'Foreground color');
    function swap() {
      [state.ink, state.paper] = [state.paper, state.ink];
      ink.value = state.ink;
      paper.value = state.paper;
    }
    action(paints, 'Swap colors', swap, 'redo');
    const context = box(options, 'ps-context');
    action(
      options,
      'Reset',
      () => {
        mode = 'move';
        crop = null;
        state.zoom = 1;
        state.dx = state.dy = 0;
        change(() => (state.doc = initial()));
      },
      'reset'
    );
    const toggle = action(
      options,
      'Toggle panels',
      () => {
        press(toggle, !root.classList.toggle('ps-wide'));
      },
      'right'
    );
    press(toggle, true);
    function choose(id) {
      mode = id;
      crop = null;
      original = false;
      root.focus({ preventScroll: true });
      refresh();
    }
    function settings() {
      context.replaceChildren();
      stage.dataset.toolMode = mode;
      for (const [key, b] of Object.entries(buttons)) press(b, mode === key);
      const a = current();
      box(context, 'ps-name', buttons[mode].title.split(' (')[0]);
      if (mode === 'brush' || mode === 'eraser') {
        for (const [key, name, min, max] of [
          ['size', 'Size', 1, 240],
          ['flow', 'Opacity', 1, 100]
        ]) {
          const row = el('label', 'ps-tool-field', name);
          context.append(row);
          const n = field(
            row,
            'Brush ' + name.toLowerCase(),
            state[key],
            (v) => (state[key] = clamp(+v, min, max)),
            'number',
            min,
            max
          );
          n.onblur = () => (n.value = state[key]);
          row.append(key === 'size' ? 'px' : '%');
        }
      } else if (mode === 'crop') {
        box(context, 'ps-hint', 'Drag to crop');
        action(context, 'Cancel crop', () => choose('move'), 'close');
        action(context, 'Apply crop', applyCrop, 'check').disabled = !crop;
      } else if (mode === 'move') {
        const row = el('label', 'ps-auto', 'Auto-select');
        context.append(row);
        const n = el('input');
        n.type = 'checkbox';
        n.checked = state.auto ?? true;
        n.onchange = () => (state.auto = n.checked);
        row.prepend(n);
        box(context, 'ps-hint', a.name);
        const looks = {
          'Blue Hour': [0, 0, 0, 0],
          'Golden Hour': [18, 8, 22, 42],
          Moonlight: [-35, 12, -25, -38],
          Mono: [10, 14, -100, 0]
        };
        const fields = Object.keys(sliders);
        const look = Object.keys(looks).find((key) => fields.every((k, i) => looks[key][i] === state.doc[k]));
        const menu = drop(
          context,
          'Color preset',
          [['', 'Custom'], ...Object.keys(looks).map((k) => [k, k])],
          look || '',
          (value) => {
            if (value) change(() => fields.forEach((k, i) => (state.doc[k] = looks[value][i])));
          }
        );
        menu.firstChild.disabled = true;
        menu.className = 'ps-look';
      } else if (mode === 'type' && a.text !== undefined) {
        bindEdit(
          field(context, 'Edit text', a.text, (v) => {
            a.text = v;
            schedule();
            thumbnail(a);
          })
        ).maxLength = 55;
        drop(
          context,
          'Font family',
          ['Helvetica Neue', 'Georgia', 'Menlo'].map((x) => [x, x]),
          a.font,
          (v) => change(() => (a.font = v))
        );
        const size = bindEdit(
          field(
            context,
            'Font size',
            a.size,
            (v) => {
              a.size = clamp(+v, 8, 240);
              schedule();
              thumbnail(a);
            },
            'number',
            8,
            240
          )
        );
        size.onblur = () => (size.value = a.size);
        bindEdit(
          field(
            context,
            'Text color',
            a.color,
            (v) => {
              a.color = v;
              schedule();
              thumbnail(a);
            },
            'color'
          )
        );
      } else if (mode === 'zoom' || mode === 'hand') {
        action(context, 'Actual pixels', () => magnify(1 / ratio), '', '100%');
        action(context, 'Fit on screen', () => magnify(0), '', 'Fit on Screen');
      } else box(context, 'ps-hint', mode === 'type' ? 'Click the image to add text' : 'Sample all layers');
    }
    action(foot, 'Zoom out', () => magnify(0.8), 'minus');
    const percentage = action(foot, 'Fit image', () => magnify(0), '', '100%');
    action(foot, 'Zoom in', () => magnify(1.25), 'plus');
    const sizeLabel = box(foot, 'ps-dimensions');
    box(foot, 'ps-hint', 'RGB/8');
    const propertiesTab = action(panels, 'Adjustments', () => setTab(false), '', 'Adjustments');
    const layersTab = action(panels, 'Layers', () => setTab(true), '', 'Layers');
    function setTab(layers) {
      root.classList.toggle('ps-layers-only', layers);
      press(propertiesTab, !layers);
      press(layersTab, layers);
    }
    function revealLayers() {
      root.classList.remove('ps-wide');
      press(toggle, true);
      if (!winCtx.expanded) setTab(true);
    }
    const hist = surface(256, 76),
      hc = hist.getContext('2d');
    hist.setAttribute('aria-label', 'RGB histogram');
    adjustments.append(hist);
    const sliders = {};
    for (const [name, limit] of [
      ['Exposure', 150],
      ['Contrast', 100],
      ['Saturation', 100],
      ['Temperature', 100]
    ]) {
      const pair = el('label', 'ps-slider', name);
      adjustments.append(pair);
      const out = el('output');
      pair.append(out);
      const n = bindEdit(
        field(
          pair,
          name,
          0,
          (v) => {
            state.doc[name] = +v;
            out.value = format(name, +v);
            if (mode === 'move') settings();
            schedule();
          },
          'range',
          -limit,
          limit
        )
      );
      sliders[name] = { n, out };
      n.ondblclick = () => change(() => (state.doc[name] = 0));
    }
    function format(k, v) {
      return (v > 0 ? '+' : '') + (k === 'Exposure' ? (v / 100).toFixed(2) : v);
    }
    box(stack, 'ps-layer-title', 'Layers');
    const mix = box(stack, 'ps-mix');
    const blend = drop(
      mix,
      'Blend mode',
      [
        ['source-over', 'Normal'],
        ['multiply', 'Multiply'],
        ['screen', 'Screen'],
        ['overlay', 'Overlay'],
        ['soft-light', 'Soft Light'],
        ['difference', 'Difference']
      ],
      current().blend,
      (v) => change(() => (current().blend = v))
    );
    const alphaLabel = el('label', '', 'Opacity');
    mix.append(alphaLabel);
    const alpha = bindEdit(
      field(
        alphaLabel,
        'Layer opacity',
        100,
        (v) => {
          current().opacity = clamp(+v, 0, 100);
          schedule();
        },
        'number',
        0,
        100
      )
    );
    alphaLabel.append('%');
    alpha.onblur = () => (alpha.value = current().opacity);
    const list = box(stack, 'ps-list'),
      bar = box(stack, 'ps-actions');
    function reorder(step) {
      const d = state.doc,
        i = d.selected;
      if (!d.layers[i + step]) return;
      change(() => {
        d.layers.splice(i + step, 0, ...d.layers.splice(i, 1));
        d.selected += step;
      });
    }
    const up = action(bar, 'Bring forward', () => reorder(1), 'up');
    const down = action(bar, 'Send backward', () => reorder(-1), 'down');
    function insert(a) {
      state.doc.selected = state.doc.layers.push(a) - 1;
      revealLayers();
    }
    action(
      bar,
      'New layer',
      () => change(() => insert(base('Layer ' + (state.doc.layers.length + 1)))),
      'plus'
    );
    const trash = action(
      bar,
      'Delete layer',
      () => {
        const d = state.doc;
        if (d.layers.length > 1)
          change(() => {
            d.layers.splice(d.selected, 1);
            d.selected = Math.min(d.layers.length - 1, d.selected);
          });
      },
      'trash'
    );
    const thumbnails = new Map();
    function thumbnail(a) {
      const n = thumbnails.get(a);
      if (!n) return;
      const c = n.getContext('2d');
      c.clearRect(0, 0, n.width, n.height);
      c.drawImage(pixels(a), 0, 0, n.width, n.height);
    }
    function layerList() {
      const d = state.doc;
      up.disabled = d.selected === d.layers.length - 1;
      down.disabled = d.selected === 0;
      trash.disabled = d.layers.length <= 1;
      blend.value = current().blend;
      alpha.value = current().opacity;
      const old = list.scrollTop;
      list.replaceChildren();
      thumbnails.clear();
      for (let i = d.layers.length - 1; i >= 0; i--) {
        const a = d.layers[i],
          line = box(list, 'ps-row');
        line.classList.toggle('ps-selected', i === d.selected);
        const eye = action(
          line,
          (a.hidden ? 'Show ' : 'Hide ') + a.name,
          () => change(() => (a.hidden = !a.hidden)),
          'eye'
        );
        eye.classList.toggle('ps-off', !!a.hidden);
        const b = action(
          line,
          'Select ' + a.name,
          () => {
            d.selected = i;
            original = false;
            refresh();
          },
          '',
          a.name
        );
        if (i === d.selected) b.setAttribute('aria-current', 'true');
        const n = surface(60, 40);
        thumbnails.set(a, n);
        b.prepend(n);
        thumbnail(a);
      }
      list.scrollTop = old;
      const row = list.querySelector('.ps-selected');
      if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
      else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)
        list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
    }
    function pixels(a) {
      const src = state.images[a.source];
      if (src && !a.strokes.length) return src;
      sc.clearRect(0, 0, width, height);
      if (src) sc.drawImage(src, 0, 0);
      if (a.text !== undefined) {
        sc.fillStyle = a.color;
        sc.font = 'bold ' + a.size + 'px "' + a.font + '"';
        sc.textBaseline = 'top';
        sc.fillText(a.text, 0, 0, width);
      }
      sc.lineCap = sc.lineJoin = 'round';
      for (const line of a.strokes) {
        sc.globalCompositeOperation = line.erase ? 'destination-out' : 'source-over';
        sc.globalAlpha = line.flow / 100;
        sc.lineWidth = line.size;
        sc.strokeStyle = line.ink;
        sc.beginPath();
        sc.moveTo(line.points[0], line.points[1]);
        sc.lineTo(line.points[0] + 0.01, line.points[1]);
        for (let i = 2; i < line.points.length; i += 2) sc.lineTo(line.points[i], line.points[i + 1]);
        sc.stroke();
      }
      sc.globalAlpha = 1;
      sc.globalCompositeOperation = 'source-over';
      return scratch;
    }
    const before = initial(),
      doc = () => (original ? before : state.doc);
    // Preview, histogram, sampler and download share the same graded pixels.
    function render() {
      const d = doc(),
        [x, y, w, h] = d.crop;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);
      for (const a of d.layers) {
        if (a.hidden) continue;
        ctx.globalAlpha = a.opacity / 100;
        ctx.globalCompositeOperation = a.blend;
        ctx.drawImage(pixels(a), a.x - x, a.y - y);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      const image = ctx.getImageData(0, 0, w, h),
        rgb = image.data;
      if (d.Exposure || d.Contrast || d.Saturation || d.Temperature) {
        const contrast = 1 + d.Contrast * 0.009,
          scale = 2 ** (d.Exposure / 100) * contrast,
          offset = 128 * (1 - contrast),
          warm = d.Temperature * 0.6,
          sat = 1 + d.Saturation / 100;
        for (let i = 0; i < rgb.length; i += 4) {
          const r = rgb[i],
            g = rgb[i + 1],
            b = rgb[i + 2];
          const grey = (0.213 * r + 0.715 * g + 0.072 * b) * (1 - sat) * scale + offset;
          rgb[i] = r * sat * scale + grey + warm;
          rgb[i + 1] = g * sat * scale + grey;
          rgb[i + 2] = b * sat * scale + grey - warm;
        }
        ctx.putImageData(image, 0, 0);
      }
      hc.clearRect(0, 0, 256, 76);
      hc.globalCompositeOperation = 'screen';
      for (let ch = 0; ch < 3; ch++) {
        const bins = new Uint32Array(256);
        for (let i = 0; i < rgb.length; i += 28) if (rgb[i + 3]) bins[rgb[i + ch]]++;
        hc.fillStyle = ['#e34453', '#34bd5a', '#377afa'][ch];
        const factor = 32 / Math.sqrt((w * h) / 1792);
        bins.forEach((count, j) => hc.fillRect(j, 76, 1, -Math.sqrt(count) * factor));
      }
    }
    function schedule() {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          render();
        });
    }
    function fitView() {
      syncButtons();
      const [, , w, h] = doc().crop,
        W = stage.clientWidth,
        H = stage.clientHeight;
      if (!W || !H) return;
      ratio = Math.max(0.04, Math.min((W - 30) / w, (H - 32) / h)) * state.zoom;
      state.dx = clamp(state.dx, (-w * ratio) / 2, (w * ratio) / 2);
      state.dy = clamp(state.dy, (-h * ratio) / 2, (h * ratio) / 2);
      Object.assign(sheet.style, {
        width: w * ratio + 'px',
        height: h * ratio + 'px',
        left: W / 2 + state.dx + 'px',
        top: H / 2 + state.dy + 'px'
      });
      percentage.textContent = Math.round(ratio * 100) + '%';
      tab.textContent =
        'Blue Hour.psd @ ' +
        percentage.textContent +
        ' (' +
        (original ? 'Original' : current().name) +
        ', RGB/8)';
      sizeLabel.textContent = w + ' × ' + h + ' px';
      drawCrop();
    }
    function magnify(f) {
      if (!f) {
        state.zoom = 1;
        state.dx = state.dy = 0;
      } else {
        const next = clamp(state.zoom * f, 0.3, 10);
        state.dx *= next / state.zoom;
        state.dy *= next / state.zoom;
        state.zoom = next;
      }
      fitView();
    }
    function refresh() {
      if (stack.contains(document.activeElement) || context.contains(document.activeElement))
        root.focus({ preventScroll: true });
      for (const [k, { n, out }] of Object.entries(sliders)) {
        n.value = state.doc[k];
        out.value = format(k, state.doc[k]);
      }
      settings();
      layerList();
      fitView();
      schedule();
    }
    function drawCrop() {
      marquee.hidden = !crop || original;
      if (!crop) return;
      const [x, y] = state.doc.crop;
      Object.assign(marquee.style, {
        left: (crop[0] - x) * ratio + 'px',
        top: (crop[1] - y) * ratio + 'px',
        width: crop[2] * ratio + 'px',
        height: crop[3] * ratio + 'px'
      });
    }
    function applyCrop() {
      if (!crop || crop[2] < 8 || crop[3] < 8) return;
      snapshot();
      state.doc.crop = crop;
      choose('move');
      magnify(0);
    }
    function coords(e) {
      const b = sheet.getBoundingClientRect(),
        [x, y, w, h] = doc().crop;
      return [
        x + Math.round(((e.clientX - b.left) * w) / b.width),
        y + Math.round(((e.clientY - b.top) * h) / b.height)
      ];
    }
    function hit(x, y) {
      return state.doc.layers.findLastIndex((a) => {
        if (a.hidden || !a.opacity || x < a.x || y < a.y || x >= a.x + width || y >= a.y + height)
          return false;
        return (
          pixels(a)
            .getContext('2d')
            .getImageData(x - a.x, y - a.y, 1, 1).data[3] > 90
        );
      });
    }
    function sample(x, y) {
      const [cx, cy] = doc().crop;
      const data = ctx.getImageData(x - cx, y - cy, 1, 1).data;
      if (data[3])
        ink.value = state.ink =
          '#' + Array.from(data.slice(0, 3), (v) => v.toString(16).padStart(2, '0')).join('');
    }
    stage.onpointerdown = (e) => {
      if (drag || e.button !== 0) return;
      e.preventDefault();
      root.focus({ preventScroll: true });
      const kind = pan ? 'hand' : mode;
      if (kind === 'zoom') {
        magnify(e.altKey ? 0.8 : 1.25);
        return;
      }
      if (original && kind !== 'hand') {
        original = false;
        fitView();
        render();
      }
      const [x, y] = coords(e),
        [cx, cy, w, h] = doc().crop;
      if (kind !== 'hand' && (x < cx || y < cy || x >= cx + w || y >= cy + h)) return;
      if (kind === 'picker' || (e.altKey && kind === 'brush')) {
        sample(x, y);
        return;
      }
      if (kind === 'type') {
        const target = hit(x, y);
        if (state.doc.layers[target]?.text !== undefined) state.doc.selected = target;
        else {
          snapshot();
          insert({
            ...base('Type'),
            text: 'Blue Hour',
            x: Math.min(x, cx + Math.max(0, w - 360)),
            y: Math.min(y, cy + Math.max(0, h - 84)),
            color: state.ink,
            font: 'Helvetica Neue',
            size: 72
          });
        }
        refresh();
        context.querySelector('input').select();
        return;
      }
      if (kind === 'move' && (state.auto ?? true)) {
        const i = hit(x, y);
        if (i >= 0 && i !== state.doc.selected) {
          state.doc.selected = i;
          refresh();
        }
      }
      let a = current();
      drag = {
        id: e.pointerId,
        kind,
        x,
        y,
        left: a.x,
        top: a.y,
        dx: state.dx - e.clientX,
        dy: state.dy - e.clientY
      };
      stage.setPointerCapture(e.pointerId);
      if (kind === 'crop') {
        crop = null;
        drawCrop();
        settings();
      }
      if (kind === 'brush' || kind === 'eraser') {
        snapshot();
        if (a.hidden) {
          insert(base('Paint'));
          a = current();
          layerList();
        }
        drag.line = {
          erase: kind === 'eraser',
          size: state.size,
          flow: state.flow,
          ink: state.ink,
          points: [x - a.x, y - a.y]
        };
        a.strokes = [...a.strokes, drag.line];
        schedule();
      }
    };
    stage.onpointermove = (e) => {
      if (mode === 'brush' || mode === 'eraser') {
        const rect = stage.getBoundingClientRect();
        Object.assign(tip.style, {
          width: Math.max(3, state.size * ratio) + 'px',
          left: e.clientX - rect.x + 'px',
          top: e.clientY - rect.y + 'px'
        });
      }
      const d = drag;
      if (!d || e.pointerId !== d.id) return;
      if (d.kind === 'hand') {
        state.dx = d.dx + e.clientX;
        state.dy = d.dy + e.clientY;
        fitView();
        return;
      }
      const [x, y] = coords(e),
        a = current();
      if (d.kind === 'crop') {
        const [cx, cy, w, h] = state.doc.crop,
          X = clamp(x, cx, cx + w),
          Y = clamp(y, cy, cy + h);
        crop = [Math.min(X, d.x), Math.min(Y, d.y), Math.abs(d.x - X), Math.abs(d.y - Y)];
        drawCrop();
        return;
      }
      if (d.kind === 'move') {
        if (!d.changed) {
          snapshot();
          d.changed = true;
        }
        a.x = clamp(d.left + x - d.x, 1 - width, width - 1);
        a.y = clamp(d.top + y - d.y, 1 - height, height - 1);
      } else if (d.line) d.line.points.push(x - a.x, y - a.y);
      schedule();
    };
    function finish(e) {
      if (!drag || drag.id !== e.pointerId) return;
      drag = null;
      if (crop && (crop[2] < 8 || crop[3] < 8)) crop = null;
      if (mode === 'crop') settings();
      drawCrop();
      thumbnail(current());
    }
    stage.onpointerup = stage.onlostpointercapture = finish;
    stage.onwheel = (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        magnify(Math.exp(-e.deltaY * 0.008));
      }
    };
    function keys(e) {
      if (drag || e.altKey) return;
      if (e.target.closest('input,select,textarea')) {
        if (e.key === 'Enter') {
          e.preventDefault();
          root.focus({ preventScroll: true });
        }
        return;
      }
      const k = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey) {
        if (k === 'z') {
          e.preventDefault();
          history(!e.shiftKey);
        }
        if (k === '0') {
          e.preventDefault();
          magnify(0);
        }
        return;
      }
      if (k === ' ' && !e.target.closest('button')) {
        e.preventDefault();
        pan = true;
        return;
      }
      if (k === 'enter' && crop) {
        e.preventDefault();
        applyCrop();
        return;
      }
      if (shortcuts[k] && !e.repeat) {
        e.preventDefault();
        choose(shortcuts[k]);
        return;
      }
      if (k === 'x') swap();
      if (k === '[' || k === ']') {
        state.size = clamp(state.size + (k === '[' ? -5 : 5), 1, 240);
        settings();
      }
      if (k.startsWith('arrow')) {
        e.preventDefault();
        if (!e.repeat) snapshot();
        const step = e.shiftKey ? 10 : 1;
        current().x += step * ((k === 'arrowright') - (k === 'arrowleft'));
        current().y += step * ((k === 'arrowdown') - (k === 'arrowup'));
        fitView();
        schedule();
      }
    }
    function release(e) {
      if (e.key === ' ' || e.type === 'blur') pan = false;
    }
    setEsc(() => {
      if (crop || original || mode === 'crop') {
        choose('move');
        return true;
      }
      return false;
    });
    const observer = new ResizeObserver(fitView);
    observer.observe(stage);
    panel.addEventListener('keydown', keys);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', release);
    setTab(false);
    refresh();
    root.focus({ preventScroll: true });
    setCleanup(() => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      panel.removeEventListener('keydown', keys);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', release);
    });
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
  function film(winCtx) {
    const { panel, viewer, controls, setCleanup, setEsc } = winCtx;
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
    setEsc(() => {
      if (!wrap.classList.contains('cinema')) return false;
      focusViewer(false);
      return true;
    });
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
    setCleanup(() => {
      stop();
      observer.disconnect();
      panel.removeEventListener('keydown', keydown);
      document.removeEventListener('visibilitychange', visibility);
      if (context) context.close().catch(() => {});
    });
  }
  // Two revisions of the same coastal illustration for the image diff.
  function tideCover(night) {
    const key = night ? 'tide-night' : 'tide-day';
    if (cache.has(key)) return cache.get(key);
    const image = surface(1280, 720),
      c = image.getContext('2d'),
      rnd = seed(8341);
    const color = (day, dark) => (night ? dark : day);
    const rock = color('#132846', '#090e27'),
      sea = 408;
    const sky = night
      ? ['#101344', '#293380', '#6350aa', '#df7aae']
      : ['#f0575a', '#ff895b', '#ffbc6c', '#ffe2a3'];
    paintRect(c, 0, 0, 1280, sea, gradient(c, 0, 0, 0, sea, ...sky));
    if (night) for (let i = 0; i < 450; i++) disk(c, rnd() * 1280, rnd() * 392, 1.7 * rnd(), '#fffe');
    const x = night ? 928 : 310,
      y = night ? 173 : 266,
      r = night ? 92 : 139;
    const glow = c.createRadialGradient(x, y, r, x, y, r * 2.5);
    glow.addColorStop(0, color('#fff68a92', '#a5daff99'));
    glow.addColorStop(1, 'transparent');
    disk(c, x, y, r * 2.5, glow);
    disk(c, x, y, r, color('#fff8bd', '#e3f9ff'));
    if (night) {
      for (let i = 0; i < 39; i++) {
        const t = rnd() * tau,
          l = rnd() * 72;
        disk(c, x + cos(t) * l, y + sin(t) * l, 13 * rnd(), '#6ca0e51f');
      }
    }
    for (let i = 0; i < 45; i++) {
      const xx = rnd() * 1400,
        yy = 95 + rnd() * 300;
      path(c, 'M' + xx + ' ' + yy + 'q40 -11 110 -6t124 0q-72 6 -234 6', color('#fff4ce3a', '#c6b7ff17'));
    }
    path(
      c,
      'M0 267Q115 281 209 349T412 385L605 411H0Z M1280 262Q1165 343 1082 339T877 413H1280Z',
      color('#cc5b6194', '#52509c')
    );
    path(
      c,
      'M0 310L95 339 155 343 241 383 348 407H0Z M1280 350L1143 365 1051 389 952 412H1280Z',
      color('#934e60', '#323976')
    );
    paintRect(
      c,
      0,
      sea,
      1280,
      720 - sea,
      gradient(
        c,
        0,
        sea,
        0,
        720,
        ...(night ? ['#596bca', '#223893', '#0b1b4f'] : ['#ed8770', '#5c6fa3', '#172e53'])
      )
    );
    for (let i = 0; i < 1260; i++) {
      const yy = sea + rnd() * 306,
        xx = rnd() * 1400 - 110;
      paintRect(c, xx, yy, 12 + rnd() * 105, 1 + rnd() * 3, rnd() < 0.5 ? '#fff3' : '#060a3a29');
    }
    for (let i = 0; i < 190; i++) {
      const depth = rnd(),
        w = (0.16 + rnd() * 0.77) * r;
      paintRect(
        c,
        x + (rnd() - 0.5) * r * (1 + depth) - w / 2,
        sea + depth * 185,
        w,
        1 + rnd() * 4,
        color('#ffecaa95', '#b2eeffab')
      );
    }
    function ship(x, y, s) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      path(c, 'M-27 0H29L20 7H-17Z', rock);
      path(c, 'M-1 -69V-5H-31Z M4 -55V-6H26Z', color('#fff5cb', '#d4d7ff'));
      c.restore();
    }
    ship(184, 457, 1);
    ship(1036, 473, 0.77);
    ship(1110, 452, 0.46);
    const tx = 743;
    c.save();
    c.translate(tx, 0);
    if (night) {
      const beam = gradient(c, 0, 0, 569, 0, '#fffbc8a6', '#fffbc800');
      path(c, 'M5 181L630 240V412L6 191Z', beam);
    }
    path(c, 'M-24 218H24L49 426H-50Z', color('#fff4d6', '#c7d5f8'));
    path(c, 'M-28 254H28L33 298H-34Z M-39 343H39L44 386H-45Z', color('#e04830', '#d0445d'));
    path(c, 'M-9 218H24L49 426H1Z', color('#421d3966', '#0d154994'));
    paintRect(c, -36, 207, 72, 14, rock);
    paintRect(c, -23, 161, 46, 47, rock);
    paintRect(c, -18, 167, 36, 30, color('#ffb953', '#fffdb7'));
    for (let j = -6; j <= 6; j += 12) paintRect(c, j, 166, 3, 32, rock);
    for (let j = -34; j <= 34; j += 8.5) paintRect(c, j, 195, 2, 14, rock);
    paintRect(c, -35, 195, 70, 2, rock);
    path(c, 'M-33 162L0 133L33 162Z', rock);
    paintRect(c, -2, 117, 4, 23, rock);
    for (const yy of [227, 272, 314, 359, 398]) paintRect(c, -10, yy, 10, 16, rock, 4);
    path(c, 'M-140 420V377H-61V420Z', color('#ffe4ba', '#acafd9'));
    path(c, 'M-150 378L-121 348H-75L-50 378Z', rock);
    paintRect(c, -122, 363, 46, 55, rock);
    for (let j = -115; j <= -93; j += 20) paintRect(c, j, 384, 11, 15, '#ffcf71');
    c.restore();
    for (let i = 0; i < 10; i++) {
      const bx = 130 + 270 * rnd(),
        by = 100 + rnd() * 100;
      c.save();
      c.translate(bx, by);
      const scale = 0.27 + 0.65 * rnd();
      c.scale(scale, scale);
      path(c, 'M-27 -12Q-10 -14 0 0Q10 -14 27 -12Q9 -9 0 7Q-10 -8 -27 -12', rock);
      c.restore();
    }
    path(
      c,
      'M27 720L252 620 328 542 437 527 502 477 566 459 593 420 725 399 809 418 879 490 986 559 1037 615 1225 720Z',
      rock
    );
    path(
      c,
      'M265 630L329 543 439 529 505 478 572 460 595 419 725 399 618 445 608 475 497 521 471 584 415 561Z',
      color('#8a4950', '#2c3874')
    );
    path(
      c,
      'M0 720V639L194 581 253 614 327 629 514 720Z M1280 720V528L1196 551 1152 622 995 661 910 720Z',
      rock
    );
    for (let j = 0; j < 90; j++) {
      const xx = rnd() * 1280,
        yy = 665 - 190 * Math.exp(-(((xx - 720) / 156) ** 2)) + rnd() * 64;
      if (xx < 260 || xx > 1050 || Math.abs(xx - 710) < 180) {
        c.save();
        c.translate(xx, yy);
        const scale = (rnd() * 1.27 + 0.2) * (xx > 500 && xx < 900 ? 0.36 : 1);
        c.scale(scale, scale);
        path(
          c,
          'M0 -168L-14 -117H-8L-26 -77H-16L-33 -27H-6V66H6V-27H33L16 -77H26L8 -117H14Z',
          color('#0b2035', '#060b21')
        );
        c.restore();
      }
    }
    cache.set(key, image);
    return image;
  }
  // Sample revisions live only inside the desktop session. No GitHub requests or writes.
  function githubWorkspace() {
    const change = (name, before, after) => ({ name, before, after });
    const index =
      'import { nextLow } from "./tides"\n\nconst port = args.port\nconst result = nextLow(port, Date.now())\nconsole.log(result.localTime)';
    const tides =
      'export function nextLow(port, now) {\n  return forecasts[port].find(event =>\n    event.type === "low" && event.time > now\n  )\n}';
    const readme = '# Tide\n\nPlan a beach walk around low tide.\n\n## Usage\ntide next -p dover';
    const history = [
      ['Show local time', change('index.ts', index.replace('localTime', 'time'), index)],
      ['Filter by port', change('tides.ts', tides.replace('[port]', ''), tides)],
      ['Document usage', change('README.md', '', readme)],
      ['Add coastal artwork', change('assets/coast.png', '', 'sunset')]
    ];
    const palette = ':root {\n  --sky: #f0575a;\n  --sea: #132846;\n  --sand: #ffe2a3;\n}';
    function branch(files, log = history) {
      return {
        files,
        log: log.map(([summary, file]) => ({ summary, files: [file] })),
        excluded: new Set(),
        mode: 'Changes',
        summary: '',
        description: '',
        selected: 0,
        revision: 0,
        part: 0
      };
    }
    const cover = change('assets/coast.png', 'sunset', 'midnight');
    return {
      project: 'tide',
      mode: 'Swipe',
      split: 50,
      layout: 'Unified',
      projects: {
        tide: {
          current: 'main',
          branches: {
            main: branch([
              cover,
              change(
                'index.ts',
                index,
                index.replace(
                  'console.log(result.localTime)',
                  'if (result) {\n  console.log(result.localTime)\n} else {\n  console.log("No low tide found")\n}'
                )
              ),
              change(
                'tides.ts',
                tides,
                tides.replace(
                  '  return forecasts[port].find',
                  '  const events = forecasts[port] ?? []\n  return events.find'
                )
              ),
              change(
                'tests/tides.test.ts',
                '',
                'import { nextLow } from "../tides"\n\ntest("unknown port", () => {\n  expect(nextLow("unknown", 0)).toBeUndefined()\n})'
              )
            ]),
            docs: branch([change('README.md', readme, readme + '\n\nTimes are local to each port.')])
          }
        },
        prism: {
          current: 'main',
          branches: {
            main: branch(
              [
                change(
                  'colors.css',
                  palette,
                  palette.replace('#f0575a', '#293380').replace('#132846', '#090e27')
                ),
                change('README.md', '', '# Prism\n\nA palette for the coast after dark.')
              ],
              [['Define coastal colors', change('colors.css', '', palette)]]
            )
          }
        }
      }
    };
  }
  function repo(winCtx) {
    const { viewer, controls, title } = winCtx;
    let s = (sessions.github ??= githubWorkspace());
    const app = box(viewer, 'gh-app');
    app.tabIndex = -1;
    title.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-github"/></svg>';
    title.append(symbols.github);
    const paths = {
      repository: 'M5 18V5a2 2 0 012-2h12v14H7a2 2 0 100 4h1m11-4v4h-3m-5-2v3m-3-16v8',
      file: 'M5 2h9l5 5v15H5z M14 2v6h5',
      code: 'M8 6l-6 6 6 6m8-12 6 6-6 6m-3-14-2 16',
      reset: 'M3 3v6h6M3 9a9 9 0 1 1 1 9',
      swap: 'M3 12h18m-6-6 6 6-6 6M9 6l-6 6 6 6'
    };
    function icon(parent, key) {
      const n = el('span', 'gh-icon');
      n.innerHTML = ico(paths[key] ? 'plus' : key);
      if (paths[key]) n.querySelector('path').setAttribute('d', paths[key]);
      parent.append(n);
    }
    function avatar(parent) {
      const img = el('img', 'gh-avatar');
      img.src = '/assets/img/toolkit/shafaex.jpg';
      img.alt = '';
      parent.append(img);
    }
    const reset = button(controls, 'Reset demo', () => {
      s = sessions.github = githubWorkspace();
      render();
    });
    icon(reset, 'reset');
    reset.title = 'Reset demo';
    controls.prepend(el('span', 'gh-local', 'Local demo'));
    function select(parent, label, values, value, fn) {
      const n = el('select');
      n.setAttribute('aria-label', label);
      values.forEach((v) => n.add(new Option(v, v)));
      n.value = value;
      n.onchange = () => fn(n.value);
      parent.append(n);
      return n;
    }
    function picker(parent, label, key, values, value, fn) {
      const node = box(parent, 'gh-picker');
      icon(node, key);
      const stack = box(node, 'gh-label');
      stack.append(el('small', '', label), el('b', '', value));
      icon(node, 'down');
      select(node, label, values, value, fn);
    }
    function segments(parent, options, active, fn) {
      const group = box(parent, 'gh-segments');
      for (const opt of options)
        press(
          button(
            group,
            opt,
            () => {
              if (active !== opt) fn(opt);
            },
            '',
            opt
          ),
          active === opt
        );
    }
    function comparison(main) {
      const area = box(main, 'gh-art');
      const frame = box(area, 'gh-compare');
      frame.dataset.mode = s.mode;
      frame.setAttribute('role', 'group');
      frame.setAttribute('aria-label', 'Lighthouse at sunset and at night');
      frame.append(tideCover(false), tideCover(true));
      if (s.mode !== '2-up') {
        if (s.mode === 'Swipe') icon(box(frame, 'gh-divider'), 'swap');
        const update = (value) => {
          s.split = +value;
          frame.style.setProperty('--split', value + '%');
          frame.style.setProperty('--blend', 1 - value / 100);
        };
        update(s.split);
        const slider = field(frame, 'Compare images', s.split, update, 'range');
        slider.title = s.mode === 'Swipe' ? 'Drag to compare' : 'Drag to blend';
      }
      const footer = box(main, 'gh-footer');
      box(footer, 'gh-old', 'Original');
      segments(footer, ['2-up', 'Swipe', 'Onion Skin'], s.mode, (mode) => {
        s.mode = mode;
        render();
      });
      box(footer, 'gh-new', 'Current');
    }
    function source(main, file, browse) {
      const lines = (str) => (str ? str.split('\n') : []);
      const before = lines(file.before),
        after = lines(file.after);
      // The demo fixtures each contain one contiguous change.
      let start = 0,
        end = 0;
      while (start < before.length && before[start] === after[start]) start++;
      while (
        end < Math.min(before.length, after.length) - start &&
        before.at(-1 - end) === after.at(-1 - end)
      )
        end++;
      const split = !browse && s.layout === 'Split';
      const scroll = box(main, 'gh-scroll');
      const code = box(scroll, 'gh-source' + (split ? ' gh-split' : ''));
      const line = (left, right, txt, sign = '') => {
        const row = box(code, sign === '+' ? 'gh-add' : sign === '-' ? 'gh-remove' : '');
        row.append(el('span', '', left));
        if (!browse && !split) row.append(el('span', '', right));
        row.append(el('code', '', sign.padEnd(2) + txt));
      };
      if (browse) {
        after.forEach((txt, i) => line(i + 1, '', txt));
        return;
      }
      const a = before.length - end,
        b = after.length - end;
      box(
        code,
        'gh-hunk',
        '@@ -' + (before.length ? 1 : 0) + ',' + before.length + ' +1,' + after.length + ' @@'
      );
      const context = (i, j) => {
        line(i + 1, j + 1, before[i]);
        if (split) line(j + 1, '', after[j]);
      };
      for (let i = 0; i < start; i++) context(i, i);
      if (split) {
        for (let i = start; i < Math.max(a, b); i++) {
          if (i < a) line(i + 1, '', before[i], '-');
          else box(code, 'gh-blank');
          if (i < b) line(i + 1, '', after[i], '+');
          else box(code, 'gh-blank');
        }
      } else {
        for (let i = start; i < a; i++) line(i + 1, '', before[i], '-');
        for (let i = start; i < b; i++) line('', i + 1, after[i], '+');
      }
      for (let i = 0; i < end; i++) context(a + i, b + i);
      const stats = box(main, 'gh-footer');
      stats.append(el('b', 'gh-new', '+' + (b - start)), el('b', 'gh-old', '-' + (a - start)));
      segments(stats, ['Unified', 'Split'], s.layout, (value) => {
        s.layout = value;
        render();
      });
    }
    // Rebuilding the list or restoring a minimized window must keep keyboard focus in the app.
    function render() {
      const focused = app.contains(document.activeElement) ? document.activeElement : null;
      const label = focused?.getAttribute('aria-label');
      const first = !app.childElementCount;
      draw();
      if (!focused && !first) return;
      const target =
        label &&
        Array.from(app.querySelectorAll('[aria-label]')).find(
          (n) => n.getAttribute('aria-label') === label && !n.disabled
        );
      (target || app).focus({ preventScroll: true });
    }
    function draw() {
      const project = s.projects[s.project],
        branch = project.current,
        state = project.branches[branch];
      const history = state.mode === 'History',
        browse = state.mode === 'Code';
      const { files, log, excluded } = state,
        revision = log[state.revision];
      const all = new Map();
      for (const entry of [...log].reverse()) for (const f of entry.files) all.set(f.name, f);
      for (const f of files) all.set(f.name, f);
      const list = browse ? [...all.values()] : history ? log : files;
      function mode(value) {
        state.mode = value;
        state.selected = 0;
        state.revision = 0;
        state.part = 0;
        render();
      }
      app.replaceChildren();
      const bar = box(app, 'gh-bar');
      picker(bar, 'Current repository', 'repository', Object.keys(s.projects), s.project, (v) => {
        s.project = v;
        render();
      });
      picker(bar, 'Current branch', 'branch', Object.keys(project.branches), branch, (v) => {
        project.current = v;
        render();
      });
      const code = button(bar, 'Code', () => mode(browse ? 'Changes' : 'Code'), '', '', 'gh-code');
      icon(code, 'code');
      code.append(el('span', '', 'Code'));
      press(code, browse);
      const profile = el('a', 'gh-profile');
      profile.href = 'https://github.com/Shafaex';
      profile.target = '_blank';
      profile.rel = 'noopener noreferrer';
      profile.title = 'View Shafaex on GitHub';
      avatar(profile);
      profile.append('Shafaex');
      bar.append(profile);
      const side = box(app, 'gh-side'),
        main = box(app, 'gh-main');
      const tabs = box(side, 'gh-tabs');
      for (const name of ['Changes', 'History']) {
        const tab = button(tabs, name, () => mode(name), '', name);
        if (name === 'Changes') tab.append(el('span', 'gh-count', files.length));
        press(tab, state.mode === name);
      }
      function checkbox(parent, label, checked, fn) {
        const n = field(parent, label, '', () => fn(n.checked), 'checkbox');
        n.checked = checked;
        return n;
      }
      const head = box(side, 'gh-listhead');
      const rows = box(side, 'gh-scroll gh-list');
      let commit, selectAll;
      const checks = [];
      function sync() {
        if (!commit) return;
        selectAll.checked = files.length > 0 && !excluded.size;
        selectAll.indeterminate = excluded.size > 0 && excluded.size < files.length;
        checks.forEach((c, i) => (c.checked = !excluded.has(files[i])));
        commit.disabled = excluded.size === files.length || !state.summary.trim();
      }
      if (history) head.append('Commit history');
      else if (browse) head.append('Files on ' + branch);
      else {
        selectAll = checkbox(head, 'Select all files', true, (yes) => {
          files.forEach((f) => (yes ? excluded.delete(f) : excluded.add(f)));
          sync();
        });
        selectAll.disabled = !files.length;
        head.append(files.length + ' changed file' + (files.length === 1 ? '' : 's'));
      }
      list.forEach((item, i) => {
        const active = i === (history ? state.revision : state.selected);
        const row = box(rows, 'gh-entry' + (active ? ' gh-active' : ''));
        if (!history && !browse)
          checks.push(
            checkbox(row, 'Include ' + item.name, true, (yes) => {
              if (yes) excluded.delete(item);
              else excluded.add(item);
              sync();
            })
          );
        const b = button(row, history ? item.summary : item.name, () => {
          if (history) {
            state.revision = i;
            state.part = 0;
          } else state.selected = i;
          const top = rows.scrollTop;
          render();
          app.querySelector('.gh-list').scrollTop = top;
        });
        if (history) {
          const label = box(b, 'gh-label');
          label.append(
            el('b', '', item.summary),
            el('small', '', 'Shafaex · ' + (item.local ? 'Local commit' : item.files[0].name))
          );
        } else {
          if (browse) icon(b, item.name.endsWith('.png') ? 'image' : 'file');
          b.append(el('span', 'gh-path', item.name));
          if (!browse) {
            const badge = box(b, item.before ? 'gh-modified' : 'gh-added', item.before ? '•' : '+');
            badge.title = item.before ? 'Modified' : 'Added';
          }
        }
        b.title = b.ariaLabel;
      });
      if (!history && !browse) {
        const form = box(side, 'gh-commit');
        const summary = box(form, 'gh-summary');
        avatar(summary);
        const input = field(summary, 'Summary', state.summary, (v) => {
          state.summary = v;
          sync();
        });
        input.placeholder = 'Summary (required)';
        input.maxLength = 72;
        const desc = el('textarea');
        desc.placeholder = 'Description';
        desc.setAttribute('aria-label', 'Description');
        desc.value = state.description;
        desc.oninput = () => (state.description = desc.value);
        form.append(desc);
        commit = button(
          form,
          'Commit to ' + branch,
          () => {
            const selected = files.filter((f) => !excluded.has(f));
            log.unshift({
              summary: state.summary.trim(),
              description: state.description.trim(),
              files: selected,
              local: true
            });
            state.files = files.filter((f) => excluded.has(f));
            excluded.clear();
            state.summary = state.description = '';
            mode('Changes');
          },
          '',
          'Commit to ' + branch,
          'gh-primary'
        );
        input.onkeydown = (e) => {
          if (e.key === 'Enter') commit.click();
        };
        sync();
        if (log[0].local) {
          const notice = box(form, 'gh-summary');
          notice.append(el('span', 'gh-path', 'Committed locally'));
          button(
            notice,
            'Undo commit',
            () => {
              const last = log.shift();
              state.files = [...last.files, ...files];
              state.summary = last.summary;
              state.description = last.description;
              mode('Changes');
            },
            '',
            'Undo'
          );
        }
      }
      if (history) {
        const meta = box(main, 'gh-meta');
        avatar(meta);
        const label = box(meta, 'gh-label');
        label.append(el('b', '', revision.summary), el('small', '', 'Shafaex · ' + branch));
        if (revision.description) box(meta, 'gh-path', revision.description).title = revision.description;
      }
      const file = history ? revision.files[state.part] : list[state.selected];
      if (!file) {
        const clean = box(main, 'gh-empty');
        icon(clean, 'check');
        box(clean, '', 'No local changes');
        button(clean, 'View history', () => mode('History'), '', 'View history');
        return;
      }
      const img = file.name.endsWith('.png'),
        header = box(main, 'gh-file');
      icon(header, img ? 'image' : 'file');
      if (history && revision.files.length > 1)
        select(
          header,
          'Committed file',
          revision.files.map((f) => f.name),
          file.name,
          (v) => {
            state.part = revision.files.findIndex((f) => f.name === v);
            render();
          }
        );
      else header.append(el('b', 'gh-path', file.name));
      if (img) {
        header.append(el('span', 'gh-dims', '1280 × 720'));
        if (!browse && file.before) comparison(main);
        else box(main, 'gh-art').append(tideCover(file.after === 'midnight'));
      } else source(main, file, browse);
    }
    render();
  }

  function vscodeApp(winCtx) {
    const { panel, viewer, controls, title, setCleanup, setEsc } = winCtx;
    const vscIco = (d) =>
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
      d +
      '"/></svg>';
    const vscMarkSvg =
      '<svg class="vsc-mark" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M17.6 2.8 9.2 10.6 4.7 7.1 2.8 8.2v7.6l1.9 1.1 4.5-3.5 8.4 7.8 3.6-1.7V4.5l-3.6-1.7Zm-.4 5.4v7.6L12.1 12l5.1-3.8Z" fill="#007acc"/>' +
      '</svg>';

    const starterFiles = [
      {
        id: 'index.html',
        folder: 'src',
        lang: 'HTML',
        badge: '<>',
        cls: 'is-html',
        content: `<article class="card">
  <div class="top">
    <span class="dot"></span>
    <span class="tag">Available for work</span>
    <span class="loc">Dhaka, BD</span>
  </div>

  <h1>Shafayat Uddin</h1>
  <p>Creative designer and front-end builder crafting fast, tactile interfaces.</p>

  <div class="actions">
    <button class="cta" data-action="hello">Say hello</button>
    <button class="ghost" data-action="accent">Switch accent</button>
  </div>
</article>`
      },
      {
        id: 'styles.css',
        folder: 'src',
        lang: 'CSS',
        badge: '#',
        cls: 'is-css',
        content: `:host {
  --accent: #007acc;
  --radius: 14px;
  display: grid;
  place-items: center;
  height: 100%;
  padding: 14px;
  box-sizing: border-box;
  font-family: -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
}

.card {
  width: min(260px, 100%);
  box-sizing: border-box;
  padding: 16px;
  border-radius: var(--radius);
  background: var(--pv-card);
  border: 1px solid var(--pv-rule);
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.22);
}

.top {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 10.5px;
  color: var(--pv-muted);
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #22c55e;
}

.loc { margin-left: auto; }

h1 {
  margin: 12px 0 6px;
  font-size: 20px;
  letter-spacing: -0.03em;
  color: var(--pv-ink);
}

p {
  margin: 0 0 14px;
  font-size: 12px;
  line-height: 1.48;
  color: var(--pv-muted);
}

.actions { display: flex; gap: 8px; }

button {
  height: 29px;
  padding: 0 12px;
  border-radius: 8px;
  font: 600 11px/1 system-ui, sans-serif;
  cursor: pointer;
}

.cta {
  border: none;
  background: var(--accent);
  color: #ffffff;
}

.ghost {
  border: 1px solid var(--pv-rule);
  background: transparent;
  color: var(--pv-ink);
}`
      },
      {
        id: 'app.js',
        folder: 'src',
        lang: 'JavaScript',
        badge: 'JS',
        cls: 'is-js',
        content: `// Interactive preview actions wired into the live card
const accents = ['#007acc', '#22c55e', '#f97316', '#a855f7'];
let index = 0;

export function onHello(log) {
  log('hello() -> "Hey from Shafaex Studio!"');
}

export function nextAccent(host, log) {
  index = (index + 1) % accents.length;
  const color = accents[index];
  host.style.setProperty('--accent', color);
  log('accent updated -> ' + color);
}`
      },
      {
        id: 'README.md',
        folder: '',
        lang: 'Markdown',
        badge: 'MD',
        cls: 'is-md',
        content: `# shafaex-portfolio

Zero-lag interactive VS Code workspace.

- Edit index.html or styles.css for instant live preview updates
- Click buttons inside Preview to stream output to Terminal
- Use Search or Source Control in the left Activity Bar
- Press Tab inside the editor to insert 2 spaces`
      }
    ];

    function makeDefaultState() {
      const files = {};
      starterFiles.forEach((f) => {
        files[f.id] = f.content;
      });
      return {
        activeFile: 'index.html',
        sideMode: 'explorer',
        sidebarOpen: true,
        showPreview: true,
        showTerminal: false,
        searchQuery: '',
        accentIdx: 0,
        files,
        logs: [
          { kind: 'info', text: 'shafaex-portfolio v2.4 ready in 8 ms' },
          { kind: 'ok', text: 'Live Preview attached (zero-iframe Shadow DOM)' }
        ]
      };
    }

    const s =
      sessions.vscode && sessions.vscode.files && sessions.vscode.activeFile
        ? sessions.vscode
        : (sessions.vscode = makeDefaultState());

    const metaById = new Map(starterFiles.map((f) => [f.id, f]));
    const isModified = (id) => s.files[id] !== metaById.get(id)?.content;
    const modifiedFiles = () => starterFiles.filter((f) => isModified(f.id));

    // Fast, safe, zero-dependency syntax highlighter (HTML / CSS / JS / Markdown)
    const escHtml = (str) => str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    function highlightCode(id, code) {
      const src = escHtml(code);
      if (id.endsWith('.html')) {
        return src.replace(
          /(&lt;\/?)([a-zA-Z0-9-]+)([\s\S]*?)(\/?&gt;)/g,
          (_, open, tag, attrs, close) => {
            const styledAttrs = attrs.replace(
              /([a-zA-Z-]+)(=)(&quot;|")([^"&]*)(&quot;|")/g,
              '<span class="tk-attr">$1</span>$2<span class="tk-str">"$4"</span>'
            );
            return (
              '<span class="tk-punc">' +
              open +
              '</span><span class="tk-tag">' +
              tag +
              '</span>' +
              styledAttrs +
              '<span class="tk-punc">' +
              close +
              '</span>'
            );
          }
        );
      }
      if (id.endsWith('.css')) {
        return src
          .replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="tk-com">$1</span>')
          .replace(/(#[0-9a-fA-F]{3,8}\b)/g, '<span class="tk-str">$1</span>')
          .replace(/(^|\n)(\s*)([a-zA-Z0-9_-]+)(\s*:)/g, '$1$2<span class="tk-attr">$3</span>$4')
          .replace(/(^|\n)(\s*)([.:a-zA-Z][^\n{]*?)(\s*\{)/g, '$1$2<span class="tk-tag">$3</span>$4')
          .replace(/\b(\d+(?:\.\d+)?)(px|em|rem|%|ms|s)?\b/g, '<span class="tk-num">$1$2</span>');
      }
      if (id.endsWith('.js')) {
        return src
          .replace(/(\/\/[^\n]*)/g, '<span class="tk-com">$1</span>')
          .replace(/('[^'\n]*'|"[^"\n]*")/g, '<span class="tk-str">$1</span>')
          .replace(
            /\b(const|let|var|function|return|export|import|if|else|for|new|true|false)\b/g,
            '<span class="tk-kw">$1</span>'
          )
          .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tk-num">$1</span>');
      }
      return src
        .replace(/^(#+\s[^\n]*)/gm, '<span class="tk-tag">$1</span>')
        .replace(/^(\s*-\s)/gm, '<span class="tk-kw">$1</span>');
    }

    // Header chrome
    title.innerHTML =
      '<span class="vsc-title-wrap">' +
      vscMarkSvg +
      '<span class="vsc-title-pill">shafaex-portfolio - Visual Studio Code</span>' +
      '</span>';

    const pvToggle = el('button', 'ctl vsc-head-btn', 'Preview');
    pvToggle.type = 'button';
    pvToggle.title = 'Toggle Live Preview';
    pvToggle.onclick = () => {
      s.showPreview = !s.showPreview;
      syncLayout();
    };

    const termToggle = el('button', 'ctl vsc-head-btn', 'Terminal');
    termToggle.type = 'button';
    termToggle.title = 'Toggle Integrated Terminal';
    termToggle.onclick = () => {
      s.showTerminal = !s.showTerminal;
      syncLayout();
    };

    const resetBtn = el('button', 'ctl vsc-head-btn', 'Reset');
    resetBtn.type = 'button';
    resetBtn.title = 'Reset starter project files';
    resetBtn.onclick = () => {
      Object.assign(s, makeDefaultState());
      renderAll();
    };
    controls.append(pvToggle, termToggle, resetBtn);

    // Main VS Code Shell
    const app = box(viewer, 'vsc-app');
    const body = box(app, 'vsc-body');

    // 1. Left Activity Bar
    const actBar = box(body, 'vsc-actbar');
    const actItems = [
      { id: 'explorer', label: 'Explorer', icon: 'M8 3h8l4 4v11H8zM16 3v5h4M4 7v14h12' },
      { id: 'search', label: 'Search', icon: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm10 17-4.35-4.35' },
      { id: 'git', label: 'Source Control', icon: 'M6 3v14M6 16q12 0 12-9M16 5a2 2 0 1 1 4 0 2 2 0 1 1-4 0M4 19a2 2 0 1 1 4 0 2 2 0 1 1-4 0' }
    ];
    const actBtns = new Map();
    let gitBadge = null;
    actItems.forEach((item) => {
      const b = el('button', 'vsc-act-btn');
      b.type = 'button';
      b.title = item.label;
      b.setAttribute('aria-label', item.label);
      b.innerHTML = vscIco(item.icon);
      if (item.id === 'git') {
        gitBadge = el('span', 'vsc-git-badge', '0');
        b.append(gitBadge);
      }
      b.onclick = () => {
        if (s.sideMode === item.id && s.sidebarOpen) {
          s.sidebarOpen = false;
        } else {
          s.sideMode = item.id;
          s.sidebarOpen = true;
        }
        syncLayout();
        renderSidebar();
      };
      actBar.append(b);
      actBtns.set(item.id, b);
    });

    // 2. Collapsible Sidebar
    const side = box(body, 'vsc-side');

    // 3. Center Editor + Optional Integrated Terminal
    const center = box(body, 'vsc-center');
    const tabBar = box(center, 'vsc-tabs');
    const crumb = box(center, 'vsc-crumb');
    const edWrap = box(center, 'vsc-ed-wrap');
    const gutter = box(edWrap, 'vsc-gutter');
    const codeStage = box(edWrap, 'vsc-code-stage');
    const codePre = el('pre', 'vsc-highlight');
    codePre.setAttribute('aria-hidden', 'true');
    const codeTa = el('textarea', 'vsc-textarea');
    codeTa.spellcheck = false;
    codeTa.setAttribute('autocapitalize', 'off');
    codeTa.setAttribute('autocomplete', 'off');
    codeTa.setAttribute('aria-label', 'Code editor');
    codeStage.append(codePre, codeTa);

    // Integrated Terminal
    const termPane = box(center, 'vsc-term');
    const termHead = box(termPane, 'vsc-term-head');
    termHead.innerHTML = '<span>TERMINAL</span><small>zsh - shafaex-portfolio</small>';
    const termClear = el('button', 'vsc-mini-btn', 'Clear');
    termClear.type = 'button';
    termClear.onclick = () => {
      s.logs = [];
      renderTerminal();
    };
    termHead.append(termClear);
    const termLog = box(termPane, 'vsc-term-log');
    const termForm = el('form', 'vsc-term-form');
    const termPrompt = el('span', 'vsc-prompt', '➜');
    const termInp = el('input', 'vsc-term-inp');
    termInp.type = 'text';
    termInp.placeholder = 'Type help, ls, status, build, clear…';
    termInp.setAttribute('aria-label', 'Terminal command');
    termForm.append(termPrompt, termInp);
    termPane.append(termLog, termForm);

    // 4. Right Live Preview Pane (Scoped Shadow DOM - zero iframe reload lag!)
    const pvPane = box(body, 'vsc-preview');
    const pvHead = box(pvPane, 'vsc-pv-head');
    pvHead.innerHTML = '<span>LIVE PREVIEW</span><small>index.html + styles.css</small>';
    const pvStage = box(pvPane, 'vsc-pv-stage');
    const pvHost = box(pvStage, 'vsc-pv-host');
    const pvShadow = pvHost.attachShadow({ mode: 'open' });

    // 5. Classic VS Code Status Bar
    const statusBar = box(app, 'vsc-status');
    const stLeft = box(statusBar, 'vsc-st-left');
    const stBranch = el('span', '', 'main');
    const stProblems = el('span', '', '0 errors');
    const stMods = el('span', '', 'clean');
    stLeft.append(stBranch, stProblems, stMods);
    const stRight = box(statusBar, 'vsc-st-right');
    const stPos = el('span', '', 'Ln 1, Col 1');
    const stSpaces = el('span', '', 'Spaces: 2');
    const stLang = el('span', '', 'HTML');
    stRight.append(stPos, stSpaces, stLang);

    function addLog(text, kind = 'info') {
      s.logs.push({ kind, text });
      if (s.logs.length > 24) s.logs.shift();
      renderTerminal();
    }

    function renderTerminal() {
      termLog.replaceChildren();
      s.logs.forEach((entry) => {
        const line = box(termLog, 'vsc-tline is-' + entry.kind);
        line.textContent = entry.text;
      });
      termLog.scrollTop = termLog.scrollHeight;
    }

    termForm.onsubmit = (e) => {
      e.preventDefault();
      const cmd = termInp.value.trim();
      termInp.value = '';
      if (!cmd) return;
      addLog('$ ' + cmd, 'cmd');
      if (cmd === 'help') {
        addLog('Commands: ls, status, build, clear, reset', 'info');
      } else if (cmd === 'ls') {
        addLog(starterFiles.map((f) => (f.folder ? f.folder + '/' : '') + f.id).join('   '), 'info');
      } else if (cmd === 'status') {
        const mods = modifiedFiles().map((f) => f.id);
        addLog(mods.length ? 'Modified: ' + mods.join(', ') : 'Working tree clean on main', 'ok');
      } else if (cmd === 'build') {
        addLog('Built 4 modules in 14 ms - 0 warnings, 0 errors', 'ok');
      } else if (cmd === 'clear') {
        s.logs = [];
        renderTerminal();
      } else if (cmd === 'reset') {
        Object.assign(s, makeDefaultState());
        renderAll();
      } else {
        addLog('Unknown command: ' + cmd + ' (type help)', 'err');
      }
    };

    const accentPalette = ['#007acc', '#22c55e', '#f97316', '#a855f7'];
    function renderPreview() {
      const htmlSrc = s.files['index.html'] || '';
      const cssSrc = s.files['styles.css'] || '';
      // Sanitize HTML strictly before injecting into isolated Shadow DOM
      const tpl = document.createElement('template');
      tpl.innerHTML = htmlSrc;
      tpl.content.querySelectorAll('script,iframe,object,embed,link,meta,base,style').forEach((n) => n.remove());
      tpl.content.querySelectorAll('*').forEach((elNode) => {
        for (const attr of [...elNode.attributes]) {
          if (attr.name.toLowerCase().startsWith('on')) elNode.removeAttribute(attr.name);
        }
      });

      const isLight = document.documentElement.dataset.theme === 'light';
      const themeTokens = isLight
        ? ':host{--pv-card:#ffffff;--pv-rule:#e2e5eb;--pv-ink:#18181b;--pv-muted:#525866;}'
        : ':host{--pv-card:#23262e;--pv-rule:#333845;--pv-ink:#f4f4f6;--pv-muted:#a0a6b3;}';

      pvShadow.innerHTML = '<style>' + themeTokens + '\n' + cssSrc + '</style>';
      pvShadow.append(tpl.content);

      const activeAccent = accentPalette[s.accentIdx % accentPalette.length];
      if (s.accentIdx > 0) pvHost.style.setProperty('--accent', activeAccent);
      else pvHost.style.removeProperty('--accent');

      pvShadow.querySelectorAll('[data-action="hello"]').forEach((b) => {
        b.onclick = () => {
          s.showTerminal = true;
          syncLayout();
          addLog('hello() -> "Hey from Shafaex Studio!"', 'ok');
        };
      });
      pvShadow.querySelectorAll('[data-action="accent"]').forEach((b) => {
        b.onclick = () => {
          s.accentIdx = (s.accentIdx + 1) % accentPalette.length;
          const col = accentPalette[s.accentIdx];
          pvHost.style.setProperty('--accent', col);
          s.showTerminal = true;
          syncLayout();
          addLog('accent updated -> ' + col, 'ok');
        };
      });
    }

    function updateGutterAndHighlight() {
      const code = s.files[s.activeFile] || '';
      const lines = code.split('\n');
      gutter.textContent = lines.map((_, i) => String(i + 1)).join('\n');
      codePre.innerHTML = highlightCode(s.activeFile, code) + '\n';
      const meta = metaById.get(s.activeFile);
      stLang.textContent = meta ? meta.lang : 'Plain Text';
      syncModifiedIndicators();
    }

    function updateCursorPos() {
      const pos = codeTa.selectionStart || 0;
      const before = codeTa.value.slice(0, pos).split('\n');
      stPos.textContent = 'Ln ' + before.length + ', Col ' + (before[before.length - 1].length + 1);
    }

    function syncModifiedIndicators() {
      const mods = modifiedFiles();
      if (gitBadge) {
        gitBadge.textContent = String(mods.length);
        gitBadge.hidden = mods.length === 0;
      }
      stMods.textContent = mods.length ? mods.length + ' modified' : 'clean';
      tabBar.querySelectorAll('.vsc-tab').forEach((t) => {
        t.classList.toggle('is-mod', isModified(t.dataset.file));
      });
    }

    function renderTabs() {
      tabBar.replaceChildren();
      starterFiles.forEach((f) => {
        const b = el(
          'button',
          'vsc-tab' + (s.activeFile === f.id ? ' is-on' : '') + (isModified(f.id) ? ' is-mod' : '')
        );
        b.type = 'button';
        b.dataset.file = f.id;
        b.innerHTML =
          '<span class="vsc-badge ' +
          f.cls +
          '">' +
          f.badge +
          '</span><span>' +
          f.id +
          '</span><i class="vsc-mod-dot"></i>';
        b.onclick = () => selectFile(f.id);
        tabBar.append(b);
      });
      const meta = metaById.get(s.activeFile);
      crumb.textContent = meta?.folder ? 'shafaex-portfolio › ' + meta.folder + ' › ' + meta.id : 'shafaex-portfolio › ' + s.activeFile;
    }

    function renderSidebar() {
      side.replaceChildren();
      if (s.sideMode === 'explorer') {
        side.append(el('div', 'vsc-side-head', 'EXPLORER'));
        side.append(el('div', 'vsc-folder', '▾ SHAFAEX-PORTFOLIO'));
        const list = box(side, 'vsc-file-list');
        starterFiles.forEach((f) => {
          const b = el('button', 'vsc-file-row' + (s.activeFile === f.id ? ' is-on' : ''));
          b.type = 'button';
          b.innerHTML =
            '<span class="vsc-badge ' +
            f.cls +
            '">' +
            f.badge +
            '</span><span class="vsc-fname">' +
            f.id +
            '</span>' +
            (isModified(f.id) ? '<span class="vsc-m">M</span>' : '');
          b.onclick = () => selectFile(f.id);
          list.append(b);
        });
      } else if (s.sideMode === 'search') {
        side.append(el('div', 'vsc-side-head', 'SEARCH'));
        const inp = el('input', 'vsc-side-inp');
        inp.type = 'search';
        inp.placeholder = 'Search across files…';
        inp.setAttribute('aria-label', 'Search workspace files');
        inp.value = s.searchQuery;
        const res = box(side, 'vsc-search-res');
        const paintRes = () => {
          res.replaceChildren();
          const q = s.searchQuery.trim().toLowerCase();
          if (!q) {
            res.append(el('div', 'vsc-side-empty', 'Type to search in 4 files'));
            return;
          }
          let hits = 0;
          starterFiles.forEach((f) => {
            const lines = (s.files[f.id] || '').split('\n');
            lines.forEach((ln, idx) => {
              if (ln.toLowerCase().includes(q) && hits < 14) {
                hits++;
                const b = el('button', 'vsc-hit');
                b.type = 'button';
                b.innerHTML = '<b>' + f.id + ':' + (idx + 1) + '</b><span>' + escHtml(ln.trim()) + '</span>';
                b.onclick = () => selectFile(f.id);
                res.append(b);
              }
            });
          });
          if (!hits) res.append(el('div', 'vsc-side-empty', 'No matches found'));
        };
        inp.oninput = () => {
          s.searchQuery = inp.value;
          paintRes();
        };
        side.append(inp, res);
        paintRes();
      } else {
        side.append(el('div', 'vsc-side-head', 'SOURCE CONTROL'));
        const mods = modifiedFiles();
        if (!mods.length) {
          side.append(el('div', 'vsc-side-empty', 'No pending changes on branch main.'));
        } else {
          const list = box(side, 'vsc-file-list');
          mods.forEach((f) => {
            const b = el('button', 'vsc-file-row');
            b.type = 'button';
            b.innerHTML =
              '<span class="vsc-badge ' +
              f.cls +
              '">' +
              f.badge +
              '</span><span class="vsc-fname">' +
              f.id +
              '</span><span class="vsc-m">M</span>';
            b.onclick = () => selectFile(f.id);
            list.append(b);
          });
          const disc = el('button', 'vsc-disc-btn', 'Discard all changes');
          disc.type = 'button';
          disc.onclick = () => {
            starterFiles.forEach((f) => (s.files[f.id] = f.content));
            addLog('Discarded uncommitted workspace changes', 'info');
            renderAll();
          };
          side.append(disc);
        }
      }
    }

    function selectFile(id) {
      s.activeFile = id;
      codeTa.value = s.files[id] || '';
      codeTa.scrollTop = 0;
      codeTa.scrollLeft = 0;
      codePre.scrollTop = 0;
      codePre.scrollLeft = 0;
      gutter.scrollTop = 0;
      renderTabs();
      renderSidebar();
      updateGutterAndHighlight();
      updateCursorPos();
    }

    function syncLayout() {
      side.hidden = !s.sidebarOpen;
      pvPane.hidden = !s.showPreview;
      termPane.hidden = !s.showTerminal;
      press(pvToggle, s.showPreview);
      press(termToggle, s.showTerminal);
      for (const [id, b] of actBtns.entries()) {
        b.classList.toggle('is-on', s.sidebarOpen && s.sideMode === id);
      }
    }

    codeTa.oninput = () => {
      s.files[s.activeFile] = codeTa.value;
      updateGutterAndHighlight();
      updateCursorPos();
      if (s.activeFile === 'index.html' || s.activeFile === 'styles.css') renderPreview();
      if (s.sideMode === 'git') renderSidebar();
    };
    codeTa.onscroll = () => {
      codePre.scrollTop = codeTa.scrollTop;
      codePre.scrollLeft = codeTa.scrollLeft;
      gutter.scrollTop = codeTa.scrollTop;
    };
    codeTa.onkeyup = updateCursorPos;
    codeTa.onclick = updateCursorPos;
    codeTa.onkeydown = (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = codeTa.selectionStart;
        const end = codeTa.selectionEnd;
        codeTa.value = codeTa.value.slice(0, start) + '  ' + codeTa.value.slice(end);
        codeTa.selectionStart = codeTa.selectionEnd = start + 2;
        codeTa.oninput();
      }
    };

    function renderAll() {
      codeTa.value = s.files[s.activeFile] || '';
      syncLayout();
      renderTabs();
      renderSidebar();
      updateGutterAndHighlight();
      updateCursorPos();
      renderPreview();
      renderTerminal();
    }

    const themeObs = new MutationObserver(() => renderPreview());
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    setEsc(() => {
      if (s.showTerminal) {
        s.showTerminal = false;
        syncLayout();
        return true;
      }
      return false;
    });

    setCleanup(() => {
      themeObs.disconnect();
    });

    renderAll();
  }

  // Draw the focus app's landscape once per palette, independently of timer ticks.
  function focusScene(scene) {
    const key = 'focus-' + scene;
    if (cache.has(key)) return cache.get(key);
    const canvas = surface(600, 1250),
      c = canvas.getContext('2d'),
      random = seed(94);
    const [top, sky, horizon, sun, rock] = {
      Dusk: ['#101331', '#503a99', '#ff9869', '#ffedbb', '#150f30'],
      Fjord: ['#041c2e', '#12628a', '#61f6db', '#dcfff8', '#051932'],
      Rose: ['#2b193b', '#853f74', '#ffa397', '#fff4bd', '#291734']
    }[scene];
    paintRect(c, 0, 0, 600, 1250, gradient(c, 0, 0, 0, 872, top, top, sky, horizon));
    for (let i = 0; i < 240; i++) disk(c, random() * 600, random() * 715, random() * 1.9, '#fff9');
    const glow = c.createRadialGradient(403, 801, 20, 403, 801, 285);
    glow.addColorStop(0, sun + 'b0');
    glow.addColorStop(1, sun + '00');
    disk(c, 403, 801, 285, glow);
    disk(c, 403, 801, 67, sun);
    for (let i = 0; i < 36; i++)
      paintRect(c, random() * 740 - 160, 674 + random() * 167, random() * 165, random() * 4, '#fff2');
    paintRect(c, 0, 872, 600, 378, gradient(c, 0, 0, 0, 365, horizon, sky, rock));
    for (let i = 0; i < 255; i++) {
      const y = random() * 282;
      paintRect(c, random() * 650 - 60, 872 + y, random() * 86, random() * 3, '#fff2');
      paintRect(
        c,
        403 + (random() - 0.5) * (118 + y * 0.6) - 22,
        872 + y,
        random() * 56,
        random() * 4,
        sun + '66'
      );
    }
    for (let layer = 0; layer < 4; layer++) {
      c.beginPath();
      let drift = 0;
      for (let x = -4; x < 606; x += 3) {
        drift = drift * 0.87 + random() * 9 - 4.5;
        const distance = Math.abs(x - 380);
        const y =
          826 +
          layer * 46 -
          distance * (0.27 + layer * 0.065) +
          sin(x / 57 + layer * 3) * 31 +
          sin(x / 22) * 10 +
          drift;
        c.lineTo(x, y);
      }
      c.lineTo(610, 870 + layer * 15);
      c.lineTo(365, 870 + layer * 6);
      c.lineTo(-4, 870 + layer * 25);
      c.fillStyle = [sky + '61', sky + 'bd', rock + 'b5', rock][layer];
      c.fill();
    }
    for (let i = 0; i < 120; i++) {
      const x = random() * 640 - 20,
        y = 1065 - Math.abs(x - 330) * 0.39;
      if (Math.abs(x - 325) < 146) continue;
      c.save();
      c.translate(x, y);
      const scale = 0.4 + random() * 1.1;
      c.scale(scale, scale);
      path(
        c,
        'M0 -155L-15 -100H-9L-25 -60H-14L-33 -17H-21L-41 25H-5V63H5V25H41L21 -17H33L14 -60H25L9 -100H15Z',
        rock
      );
      c.restore();
    }
    paintRect(c, 0, 900, 600, 350, gradient(c, 0, 900, 0, 1220, rock + '00', rock, top));
    cache.set(key, canvas);
    return canvas;
  }
  function timerApp(winCtx) {
    const { viewer, controls, setCleanup, setEsc } = winCtx;
    const modes = { Code: [45, 15, 'Dusk'], Design: [30, 10, 'Rose'], Study: [25, 5, 'Fjord'] };
    const defaults = () => ({
      mode: 'Code',
      Work: 45,
      Rest: 15,
      scene: 'Dusk',
      stage: 'Work',
      left: 45,
      device: 'iPhone 16',
      round: 1,
      ring: true,
      profile: true,
      logs: []
    });
    const state = (sessions.timer ??= defaults());
    const folds = new Set();
    const layout = box(viewer, 'rn-studio'),
      stage = box(layout, 'rn-stage'),
      tools = box(layout, 'rn-tools');
    const device = box(stage, 'rn-device'),
      screen = box(device, 'rn-screen');
    layout.tabIndex = -1;
    layout.focus({ preventScroll: true });
    const regions = new Map();
    function region(parent, key, cls) {
      const n = box(parent, cls);
      n.dataset.component = key;
      regions.set(key, n);
      return n;
    }
    const background = region(screen, 'Landscape', 'rn-art');
    const status = box(screen, 'rn-status'),
      time = box(status);
    box(status, 'rn-camera');
    const symbols = box(status, 'rn-signal');
    symbols.innerHTML =
      '<svg viewBox="0 0 72 18" fill="currentColor" aria-hidden="true"><path d="M1 16v-4h3v4zm5 0V9h3v7zm5 0V6h3v10zm5 0V3h3v13zM24 6q9-9 18 0l-9 10Z"/><rect x="48" y="3" width="21" height="12" rx="3" stroke="currentColor" fill="none"/><rect x="50" y="5" width="16" height="8" rx="1"/></svg>';
    const profile = region(screen, 'Profile', 'rn-profile'),
      photo = el('img');
    photo.src = '/assets/img/toolkit/shafaex.jpg';
    photo.alt = '';
    profile.append(photo, 'Shafaex');
    const choices = region(screen, 'ModePicker', 'rn-modes');
    const modesUI = Object.keys(modes).map((key) => button(choices, key, () => preset(key), '', key));
    const timer = region(screen, 'FocusTimer', 'rn-timer');
    const dial = region(timer, 'ProgressRing', 'rn-ring');
    dial.innerHTML =
      '<svg viewBox="0 0 120 120" fill="none" aria-hidden="true"><circle cx="60" cy="60" r="57" stroke="#ffffff45" stroke-width="2"/><circle cx="60" cy="60" r="57" pathLength="100" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="100" transform="rotate(-90 60 60)"/></svg>';
    const arc = dial.querySelector('circle:last-child');
    const readout = region(timer, 'Countdown', 'rn-readout');
    const label = box(readout, 'rn-phase'),
      value = box(readout, 'rn-time'),
      session = box(readout, 'rn-round');
    const actions = region(screen, 'Controls', 'rn-actions');
    function tool(parent, name, cb, path) {
      const b = button(parent, name, cb, 'plus');
      b.querySelector('path').setAttribute('d', path);
      b.title = name;
      return b;
    }
    const rewind = 'M3 3v6h6M3 9a9 9 0 1 1 1 9';
    tool(actions, 'Reset', reset, rewind);
    const start = button(actions, 'Start', () => (running ? pause() : play()), '', '', 'rn-play');
    tool(actions, 'Skip', () => advance(true), 'M5 5l11 7-11 7zM19 5v14');
    box(screen, 'rn-home');
    const clock = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Dhaka'
    });
    function tickClock() {
      time.textContent = clock.format(new Date()).split(/\s/)[0];
    }
    tickClock();
    const clockID = setInterval(tickClock, 15000);
    const platform = el('select', 'rn-device-select');
    platform.setAttribute('aria-label', 'Preview device');
    for (const name of ['iPhone 16', 'Pixel 9']) platform.add(new Option(name, name));
    platform.onchange = () => {
      state.device = platform.value;
      log('Device: ' + state.device);
      paint();
      if (activeTab === 'Sources') showSource();
    };
    controls.append(platform);
    tool(
      controls,
      'Reload app',
      () => {
        stop();
        Object.assign(state, defaults());
        selected = 'FocusTimer';
        search = '';
        folds.clear();
        collapsed.clear();
        inspect(false);
        paint();
        tab('Components');
        log('Reloaded Focus');
      },
      rewind
    );
    const tabs = box(tools, 'rn-tabs'),
      workspace = box(tools, 'rn-workspace');
    let activeTab,
      selected = 'FocusTimer',
      search = '',
      picking = false,
      highlighted,
      flashID;
    const collapsed = new Set();
    const inspectBtn = tool(
      tabs,
      'Inspect element',
      () => inspect(!picking),
      'M3 9V3h6m6 0h6v6M3 15v6h6M9 8l12 5-5 2 4 5-2 2-5-5-2 4z'
    );
    const sections = ['Components', 'Sources', 'Console'];
    const tabButtons = sections.map((key) => button(tabs, key, () => tab(key), '', key));
    const tree = box(workspace, 'rn-tree'),
      detail = box(workspace, 'rn-detail');
    const filter = field(
      tree,
      'Filter components',
      '',
      (v) => {
        search = v;
        renderTree();
      },
      'search'
    );
    filter.placeholder = 'Filter components';
    const nodes = box(tree, 'rn-scroll');
    const source = box(tools, 'rn-source rn-scroll');
    const terminal = box(tools, 'rn-console');
    const consoleBar = box(terminal, 'rn-console-bar');
    button(consoleBar, 'Open console', () => tab('Console'), '', 'Console');
    tool(
      consoleBar,
      'Clear console',
      () => {
        state.logs = [];
        lines.replaceChildren();
      },
      'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0M6 6l12 12'
    );
    const lines = box(terminal, 'rn-scroll rn-logs');
    const prompt = box(terminal, 'rn-prompt', '›');
    const command = field(prompt, 'Timer command', '', () => {});
    command.placeholder = 'help';
    command.spellcheck = false;
    command.autocomplete = 'off';
    command.onkeydown = (e) => {
      if (e.key !== 'Enter' || !command.value.trim()) return;
      e.preventDefault();
      const key = command.value.trim().replace(/\(\);?$/, '');
      command.value = '';
      const commands = {
        start: play,
        pause,
        skip: () => advance(true),
        reset,
        help: () => log('start()   pause()   skip()   reset()   status()'),
        status: () => log(state.mode + ' · ' + state.stage + ' · ' + value.textContent)
      };
      if (Object.hasOwn(commands, key)) commands[key]();
      else log('Unknown command. Type help for timer commands.');
    };
    function appendLog(msg) {
      const row = box(lines, 'rn-message');
      row.append(el('span', '', 'LOG'), msg);
      if (lines.children.length > 40) lines.firstChild.remove();
      lines.scrollTop = lines.scrollHeight;
    }
    function log(msg) {
      state.logs.push(msg);
      if (state.logs.length > 40) state.logs.shift();
      appendLog(msg);
    }
    function tab(key) {
      activeTab = key;
      tabButtons.forEach((b, i) => press(b, key === sections[i]));
      workspace.hidden = key !== 'Components';
      source.hidden = key !== 'Sources';
      terminal.classList.toggle('rn-expanded', key === 'Console');
      prompt.hidden = key !== 'Console';
      if (key === 'Components') {
        filter.value = search;
        renderTree();
        properties();
      } else {
        inspect(false);
        if (key === 'Sources') showSource();
      }
      lines.scrollTop = lines.scrollHeight;
    }
    // The hierarchy and properties reflect the live preview, including focus picking.
    const hierarchy = [
      ['App', 0],
      ['SafeAreaView', 1],
      ['Landscape', 2],
      ['Profile', 2],
      ['ModePicker', 2],
      ['FocusTimer', 2],
      ['ProgressRing', 3],
      ['Countdown', 3],
      ['Controls', 2]
    ];
    regions.set('App', screen);
    regions.set('SafeAreaView', screen);
    function mark(key) {
      clearTimeout(flashID);
      highlighted?.classList.remove('rn-mark');
      highlighted = regions.get(key);
      highlighted?.classList.add('rn-mark');
    }
    function choose(key) {
      selected = key;
      inspect(false);
      search = '';
      collapsed.clear();
      tab('Components');
      nodes.querySelector('[aria-label="Select ' + key + '"]').focus({ preventScroll: true });
      mark(key);
      flashID = setTimeout(() => mark(null), 850);
    }
    function inspect(on) {
      if (on && activeTab !== 'Components') tab('Components');
      picking = on;
      press(inspectBtn, on);
      screen.classList.toggle('rn-pick', on);
      mark(null);
    }
    screen.onpointermove = (e) => {
      if (picking) mark(e.target.closest('[data-component]')?.dataset.component || 'SafeAreaView');
    };
    screen.onpointerleave = () => {
      if (picking) mark(null);
    };
    screen.addEventListener(
      'click',
      (e) => {
        if (!picking) return;
        e.preventDefault();
        e.stopPropagation();
        choose(e.target.closest('[data-component]')?.dataset.component || 'SafeAreaView');
      },
      true
    );
    setEsc(() => {
      if (!picking) return false;
      inspect(false);
      return true;
    });
    function renderTree() {
      mark(null);
      nodes.replaceChildren();
      let hiddenDepth = Infinity;
      hierarchy.forEach(([key, depth], i) => {
        if (search) {
          if (!key.toLowerCase().includes(search.toLowerCase())) return;
        } else if (depth > hiddenDepth) return;
        hiddenDepth = collapsed.has(key) ? depth : Infinity;
        const row = box(nodes, 'rn-node');
        row.style.setProperty('--depth', search ? 0 : depth);
        if (!search && hierarchy[i + 1]?.[1] > depth) {
          const fold = button(
            row,
            'Toggle ' + key,
            () => {
              if (collapsed.has(key)) collapsed.delete(key);
              else collapsed.add(key);
              renderTree();
              nodes.querySelector('[aria-label="Toggle ' + key + '"]').focus({ preventScroll: true });
            },
            'down',
            '',
            'rn-fold'
          );
          fold.setAttribute('aria-expanded', String(!collapsed.has(key)));
        } else box(row, 'rn-indent');
        const b = button(row, 'Select ' + key, () => choose(key), '', key);
        press(b, key === selected);
        row.onpointerenter = () => {
          if (!picking) mark(key);
        };
        row.onpointerleave = () => {
          if (!picking) mark(null);
        };
      });
      if (!nodes.childElementCount) box(nodes, 'rn-empty', 'No matches');
    }
    const metrics = {};
    function properties() {
      detail.replaceChildren();
      const title = box(detail, 'rn-heading', selected);
      tool(title, 'View source', () => tab('Sources'), 'M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18');
      const list = box(detail, 'rn-scroll rn-props');
      let groupBody;
      function prop(name) {
        return box(groupBody, 'rn-prop', name + ':');
      }
      function group(name) {
        const header = button(
          list,
          'Toggle ' + name,
          () => {
            if (folds.has(name)) folds.delete(name);
            else folds.add(name);
            body.hidden = folds.has(name);
            header.setAttribute('aria-expanded', String(!body.hidden));
          },
          'down',
          name,
          'rn-group'
        );
        const body = box(list);
        groupBody = body;
        body.hidden = folds.has(name);
        header.setAttribute('aria-expanded', String(!body.hidden));
      }
      function picker(name, key, values, cb) {
        const n = el('select');
        n.setAttribute('aria-label', name);
        values.forEach((v) => n.add(new Option(v, v)));
        n.value = state[key];
        n.onchange = () => cb(n.value);
        prop(name).append(n);
      }
      function duration(key) {
        const row = prop(key.toLowerCase());
        const amount = el('span', 'rn-number', state[key] + 's');
        const slider = field(
          row,
          key,
          state[key],
          (val) => {
            stop();
            state[key] = Number(val);
            if (state.stage === key) state.left = state[key];
            amount.textContent = val + 's';
            paint();
          },
          'range',
          5,
          90
        );
        slider.onchange = () => log(key + ' duration: ' + state[key] + 's');
        row.append(amount);
      }
      function toggle(name, key) {
        const n = field(
          prop(name),
          name,
          '',
          () => {
            state[key] = n.checked;
            paint();
            log(name + ': ' + state[key]);
          },
          'checkbox'
        );
        n.checked = state[key];
      }
      group('props');
      const groups = {
        appearance: () => {
          picker('scene', 'scene', ['Dusk', 'Fjord', 'Rose'], (v) => {
            state.scene = v;
            paint();
            log('Scene: ' + v);
          });
          toggle('showRing', 'ring');
          toggle('showProfile', 'profile');
        },
        intervals: () => {
          picker('mode', 'mode', Object.keys(modes), (v) => {
            preset(v);
            detail.querySelector('select').focus({ preventScroll: true });
          });
          duration('Work');
          duration('Rest');
        },
        hooks: () => {
          group('hooks');
          for (const key of ['phase', 'running', 'remaining', 'round'])
            metrics[key] = box(prop(key), 'rn-number');
        }
      };
      if (['Landscape', 'ProgressRing', 'Profile', 'SafeAreaView'].includes(selected)) {
        groups.appearance();
        groups.hooks();
      } else {
        groups.intervals();
        if (['Countdown', 'Controls'].includes(selected)) groups.hooks();
        else {
          group('appearance');
          groups.appearance();
          groups.hooks();
        }
      }
      updateMetrics();
    }
    function showSource() {
      source.replaceChildren();
      const file = box(source, 'rn-heading', 'Focus / ' + selected + '.tsx');
      button(file, 'Edit props', () => tab('Components'), '', 'Edit props');
      // Read-only JSX representation of the selected component and its live props.
      const props = {
        App: ['user="Shafaex"'],
        SafeAreaView: ['device="' + state.device + '"'],
        Landscape: ['scene="' + state.scene + '"'],
        Profile: ['name="Shafaex"', 'visible={' + state.profile + '}'],
        ModePicker: ['mode="' + state.mode + '"', 'onChange={setMode}'],
        FocusTimer: ['mode="' + state.mode + '"', 'work={' + state.Work + '}', 'rest={' + state.Rest + '}'],
        ProgressRing: ['visible={' + state.ring + '}', 'progress={remaining / duration}'],
        Countdown: ['phase={phase}', 'seconds={remaining}'],
        Controls: ['onPress={toggle}', 'onReset={reset}', 'onSkip={skip}']
      };
      source.scrollTop = 0;
      source.scrollLeft = 0;
      const code = box(source, 'rn-jsx');
      const index = hierarchy.findIndex(([key]) => key === selected),
        depth = hierarchy[index][1];
      let line = 0;
      function row(text, cls = '') {
        const n = box(code, 'rn-line');
        n.append(el('span', '', ++line), el('span', cls, text));
      }
      row('import React from "react"', 'rn-keyword');
      const subtree = [selected];
      for (let i = index + 1; i < hierarchy.length && hierarchy[i][1] > depth; i++)
        subtree.push(hierarchy[i][0]);
      row('import {', 'rn-keyword');
      row('  ' + subtree.join(', '), 'rn-tag');
      row('} from "./components"', 'rn-keyword');
      row('');
      row('export default function Preview({', 'rn-keyword');
      row('  phase, remaining, duration, setMode,');
      row('  toggle, reset, skip');
      row('}) {', 'rn-keyword');
      row('  return (');
      const stack = [];
      function close() {
        const item = stack.pop();
        row(item.pad + '</' + item.name + '>', 'rn-tag');
      }
      for (let i = index; i < hierarchy.length; i++) {
        const [name, level] = hierarchy[i];
        if (i > index && level <= depth) break;
        while (stack.length > level - depth) close();
        const pad = ' '.repeat((level - depth) * 2 + 4),
          nested = hierarchy[i + 1]?.[1] > level;
        row(pad + '<' + name, 'rn-tag');
        for (const attr of props[name]) row(pad + '  ' + attr, 'rn-attr');
        row(pad + (nested ? '>' : '/>'), 'rn-tag');
        if (nested) stack.push({ pad, name });
      }
      while (stack.length) close();
      row('  )');
      row('}');
    }
    let running = false,
      deadline = 0,
      tickID;
    function updateMetrics() {
      if (!metrics.phase) return;
      const values = {
        phase: state.stage,
        running: String(running),
        remaining: Math.ceil(state.left) + 's',
        round: String(state.round)
      };
      for (const key in values)
        if (metrics[key].textContent !== values[key]) metrics[key].textContent = values[key];
    }
    function paintTime() {
      const seconds = Math.ceil(state.left);
      const formatted = [Math.floor(seconds / 60), seconds % 60]
        .map((n) => String(n).padStart(2, '0'))
        .join(':');
      if (value.textContent !== formatted) value.textContent = formatted;
      arc.style.strokeDashoffset = 100 * (1 - state.left / state[state.stage]);
      updateMetrics();
    }
    function paint() {
      const scene = focusScene(state.scene);
      if (scene !== background.firstChild) background.replaceChildren(scene);
      dial.hidden = !state.ring;
      profile.hidden = !state.profile;
      platform.value = state.device;
      device.classList.toggle('rn-android', state.device === 'Pixel 9');
      modesUI.forEach((b) => press(b, b.textContent === state.mode));
      label.textContent = state.stage + ' interval';
      session.textContent = 'Round ' + String(state.round).padStart(2, '0');
      const name = running ? 'Pause' : 'Start';
      start.innerHTML = ico(running ? 'pause' : 'play');
      start.append(name);
      start.setAttribute('aria-label', name);
      paintTime();
    }
    function preset(key) {
      stop();
      state.mode = key;
      [state.Work, state.Rest, state.scene] = modes[key];
      reset();
      properties();
      if (activeTab === 'Sources') showSource();
    }
    function stop() {
      clearInterval(tickID);
      running = false;
    }
    function play() {
      if (running) return;
      deadline = performance.now() + state.left * 1000;
      running = true;
      tickID = setInterval(tick, 125);
      paint();
      log(state.mode + ' · ' + state.stage + ' started');
    }
    function tick() {
      state.left = Math.max(0, (deadline - performance.now()) / 1000);
      if (!state.left) advance(false);
      else paintTime();
    }
    function pause() {
      if (!running) return;
      tick();
      stop();
      paint();
      log('Paused at ' + value.textContent);
    }
    function reset() {
      stop();
      state.stage = 'Work';
      state.left = state.Work;
      state.round = 1;
      paint();
      log(state.mode + ' · ' + state.Work + 's work / ' + state.Rest + 's rest');
    }
    function advance(manual) {
      state.stage = state.stage === 'Work' ? 'Rest' : 'Work';
      if (state.stage === 'Work') state.round++;
      state.left = state[state.stage];
      deadline = performance.now() + state.left * 1000;
      paint();
      log((manual ? 'Skipped to ' : 'Next: ') + state.stage + ' interval');
    }
    state.logs.forEach(appendLog);
    if (!state.logs.length) {
      log('Focus mounted · Shafaex');
      log(state.mode + ' · ' + state.Work + 's work / ' + state.Rest + 's rest');
    }
    tab('Components');
    paint();
    setCleanup(() => {
      if (running) pause();
      clearInterval(clockID);
      clearTimeout(flashID);
    });
  }

  function excelApp(winCtx) {
    const { panel, viewer, controls, title, setCleanup, setEsc } = winCtx;
    const xlIco = (d) =>
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
      d +
      '"/></svg>';
    const xlBtn = (parent, label, fn, icon = '', text = '', cls = '') => {
      const b = el('button', 'xl-btn ' + cls);
      b.type = 'button';
      b.title = label;
      b.setAttribute('aria-label', label);
      if (icon) b.innerHTML = xlIco(icon);
      if (text) b.append(el('span', '', text));
      b.onclick = fn;
      parent.append(b);
      return b;
    };

    function makeDefaultWorkbook() {
      return {
        activeSheet: 0,
        ribbon: 'Home',
        sel: { r: 1, c: 4 },
        showChart: true,
        chartType: 'column',
        showFormulas: false,
        showBars: true,
        showGrid: true,
        showFormulaBar: true,
        showHeadings: true,
        zoom: 100,
        styles: {},
        past: [],
        future: [],
        sheets: [
          {
            name: 'Campaigns',
            label: 'Q1 Performance',
            chartLabelCol: 0,
            chartValueCol: 4,
            chartTitle: 'Revenue',
            barCol: 4,
            headers: ['Channel', 'Spend', 'Clicks', 'Orders', 'Revenue', 'CPC', 'ROAS'],
            colWidths: [114, 68, 66, 62, 78, 56, 64],
            formats: ['text', 'currency', 'int', 'int', 'currency', 'currency2', 'x'],
            editableCols: [0, 1, 2, 3, 4],
            rows: [
              ['Meta Reels', '420', '2840', '64', '2180', '=B2/C2', '=E2/B2'],
              ['Google Search', '580', '1920', '82', '3440', '=B3/C3', '=E3/B3'],
              ['YouTube Shorts', '310', '3410', '41', '1490', '=B4/C4', '=E4/B4'],
              ['Instagram Story', '260', '1680', '38', '1320', '=B5/C5', '=E5/B5'],
              ['Email Drops', '95', '1140', '53', '1860', '=B6/C6', '=E6/B6'],
              ['Creator Collab', '340', '2190', '49', '1970', '=B7/C7', '=E7/B7']
            ],
            totals: ['Total', '=SUM(B2:B7)', '=SUM(C2:C7)', '=SUM(D2:D7)', '=SUM(E2:E7)', '=B8/C8', '=E8/B8'],
            newRow: (rowNum) => ['New Campaign', '150', '800', '20', '640', `=B${rowNum}/C${rowNum}`, `=E${rowNum}/B${rowNum}`]
          },
          {
            name: 'Roastery',
            label: 'Daily Coffee Bar',
            chartLabelCol: 0,
            chartValueCol: 4,
            chartTitle: 'Drink Revenue',
            barCol: 4,
            headers: ['Drink', 'Sold', 'Price', 'Cost', 'Revenue', 'Margin'],
            colWidths: [118, 64, 68, 68, 84, 72],
            formats: ['text', 'int', 'currency2', 'currency2', 'currency2', 'percent'],
            editableCols: [0, 1, 2, 3],
            rows: [
              ['Espresso', '147', '3.50', '0.85', '=B2*C2', '=(C2-D2)/C2'],
              ['Cortado', '64', '4.25', '1.10', '=B3*C3', '=(C3-D3)/C3'],
              ['Cold Brew', '92', '5.00', '1.15', '=B4*C4', '=(C4-D4)/C4'],
              ['Flat White', '114', '4.75', '1.25', '=B5*C5', '=(C5-D5)/C5'],
              ['Matcha Latte', '78', '5.50', '1.65', '=B6*C6', '=(C6-D6)/C6'],
              ['Mocha', '49', '5.25', '1.50', '=B7*C7', '=(C7-D7)/C7']
            ],
            totals: ['Total', '=SUM(B2:B7)', '=AVERAGE(C2:C7)', '=AVERAGE(D2:D7)', '=SUM(E2:E7)', '=AVERAGE(F2:F7)'],
            newRow: (rowNum) => ['Iced Latte', '40', '4.50', '1.20', `=B${rowNum}*C${rowNum}`, `=(C${rowNum}-D${rowNum})/C${rowNum}`]
          },
          {
            name: 'Budget',
            label: 'Studio Expenses',
            chartLabelCol: 0,
            chartValueCol: 3,
            chartTitle: 'Actual Spend',
            barCol: 3,
            headers: ['Item', 'Category', 'Planned', 'Actual', 'Variance'],
            colWidths: [132, 92, 82, 82, 86],
            formats: ['text', 'text', 'currency', 'currency', 'variance'],
            editableCols: [0, 1, 2, 3],
            rows: [
              ['Creative Cloud', 'Software', '60', '55', '=C2-D2'],
              ['Figma Pro', 'Software', '15', '15', '=C3-D3'],
              ['Cloud & Domains', 'Web', '35', '24', '=C4-D4'],
              ['Camera Fund', 'Gear', '220', '185', '=C5-D5'],
              ['Studio & Coffee', 'Workspace', '90', '104', '=C6-D6'],
              ['Books & Courses', 'Learning', '75', '48', '=C7-D7']
            ],
            totals: ['Total', '', '=SUM(C2:C7)', '=SUM(D2:D7)', '=SUM(E2:E7)'],
            newRow: (rowNum) => ['New Expense', 'General', '50', '45', `=C${rowNum}-D${rowNum}`]
          }
        ]
      };
    }

    const s = (sessions.excel ??= makeDefaultWorkbook());
    const colLetter = (c) => String.fromCharCode(65 + c);
    const cellRef = (r, c) => colLetter(c) + (r + 1);
    const styleKey = (si, r, c) => `${si}:${r}:${c}`;
    const curSheet = () => s.sheets[s.activeSheet] || s.sheets[0];

    function rebuildTotals(sheet) {
      const n = sheet.rows.length + 1;
      const tot = n + 1;
      if (sheet.name === 'Campaigns') {
        sheet.totals = ['Total', `=SUM(B2:B${n})`, `=SUM(C2:C${n})`, `=SUM(D2:D${n})`, `=SUM(E2:E${n})`, `=B${tot}/C${tot}`, `=E${tot}/B${tot}`];
      } else if (sheet.name === 'Roastery') {
        sheet.totals = ['Total', `=SUM(B2:B${n})`, `=AVERAGE(C2:C${n})`, `=AVERAGE(D2:D${n})`, `=SUM(E2:E${n})`, `=AVERAGE(F2:F${n})`];
      } else {
        sheet.totals = ['Total', '', `=SUM(C2:C${n})`, `=SUM(D2:D${n})`, `=SUM(E2:E${n})`];
      }
    }

    function snapshot() {
      const snap = JSON.stringify({
        activeSheet: s.activeSheet,
        sheets: s.sheets.map((sh) => ({ rows: sh.rows, totals: sh.totals })),
        styles: s.styles
      });
      s.past.push(snap);
      if (s.past.length > 30) s.past.shift();
      s.future.length = 0;
    }

    function restoreSnap(raw) {
      const data = JSON.parse(raw);
      s.activeSheet = data.activeSheet;
      s.styles = data.styles || {};
      data.sheets.forEach((sh, i) => {
        if (!s.sheets[i]) return;
        s.sheets[i].rows = sh.rows;
        s.sheets[i].totals = sh.totals;
      });
      s.sel.r = clamp(s.sel.r, 1, curSheet().rows.length + 1);
      s.sel.c = clamp(s.sel.c, 0, curSheet().headers.length - 1);
      renderAll();
    }

    function undoRedo(isUndo) {
      const from = isUndo ? s.past : s.future;
      const to = isUndo ? s.future : s.past;
      if (!from.length) return;
      to.push(
        JSON.stringify({
          activeSheet: s.activeSheet,
          sheets: s.sheets.map((sh) => ({ rows: sh.rows, totals: sh.totals })),
          styles: s.styles
        })
      );
      restoreSnap(from.pop());
    }

    function rawCell(sheet, r, c) {
      if (r === 0) return sheet.headers[c] ?? '';
      if (r <= sheet.rows.length) return sheet.rows[r - 1][c] ?? '';
      if (r === sheet.rows.length + 1) return sheet.totals[c] ?? '';
      return '';
    }

    function setRawCell(sheet, r, c, value) {
      if (r < 1 || r > sheet.rows.length + 1 || c < 0 || c >= sheet.headers.length) return;
      if (r <= sheet.rows.length) sheet.rows[r - 1][c] = String(value);
      else sheet.totals[c] = String(value);
    }

    // Safe zero-eval recursive-descent Excel formula evaluator (SUM, AVERAGE, MAX, MIN, COUNT, + - * / ()).
    function evalCell(sheet, r, c, seen = new Set()) {
      const key = `${r}:${c}`;
      if (seen.has(key)) return { value: 0, error: '#REF!' };
      const raw = String(rawCell(sheet, r, c) ?? '').trim();
      if (!raw) return { value: '', num: null };
      if (!raw.startsWith('=')) {
        const cleaned = raw.replace(/[$,%x,]/g, '');
        const n = cleaned !== '' && Number.isFinite(Number(cleaned)) ? Number(cleaned) : null;
        return { value: n !== null ? n : raw, num: n };
      }
      const nextSeen = new Set(seen);
      nextSeen.add(key);

      const getRangeNums = (aRef, bRef) => {
        const parseRef = (tok) => {
          const m = /^([A-Z]+)(\d+)$/i.exec(tok.trim());
          if (!m) return null;
          return { c: m[1].toUpperCase().charCodeAt(0) - 65, r: parseInt(m[2], 10) - 1 };
        };
        const p1 = parseRef(aRef),
          p2 = parseRef(bRef);
        if (!p1 || !p2) return [];
        const out = [];
        const r0 = Math.min(p1.r, p2.r),
          r1 = Math.max(p1.r, p2.r);
        const c0 = Math.min(p1.c, p2.c),
          c1 = Math.max(p1.c, p2.c);
        for (let rr = r0; rr <= r1; rr++) {
          for (let cc = c0; cc <= c1; cc++) {
            const ev = evalCell(sheet, rr, cc, nextSeen);
            if (typeof ev.num === 'number' && Number.isFinite(ev.num)) out.push(ev.num);
          }
        }
        return out;
      };

      try {
        let expr = raw.slice(1).trim();
        // Evaluate aggregate functions like SUM(B2:B7), AVERAGE(C2:C7), MAX(...), MIN(...), COUNT(...)
        expr = expr.replace(/\b(SUM|AVERAGE|AVG|MAX|MIN|COUNT)\s*\(([^()]+)\)/gi, (_, fn, argStr) => {
          const nums = [];
          for (const part of argStr.split(',')) {
            const p = part.trim();
            if (p.includes(':')) {
              const [a, b] = p.split(':');
              nums.push(...getRangeNums(a, b));
            } else if (/^[A-Z]+\d+$/i.test(p)) {
              const cc = p[0].toUpperCase().charCodeAt(0) - 65;
              const rr = parseInt(p.slice(1), 10) - 1;
              const ev = evalCell(sheet, rr, cc, nextSeen);
              if (typeof ev.num === 'number') nums.push(ev.num);
            } else if (Number.isFinite(Number(p))) {
              nums.push(Number(p));
            }
          }
          const op = fn.toUpperCase();
          if (op === 'COUNT') return String(nums.length);
          if (!nums.length) return '0';
          if (op === 'SUM') return String(nums.reduce((a, b) => a + b, 0));
          if (op === 'AVERAGE' || op === 'AVG') return String(nums.reduce((a, b) => a + b, 0) / nums.length);
          if (op === 'MAX') return String(Math.max(...nums));
          if (op === 'MIN') return String(Math.min(...nums));
          return '0';
        });

        // Replace cell references like B2, E8 with their numeric value
        expr = expr.replace(/\b([A-Z]+)(\d+)\b/gi, (_, col, row) => {
          const cc = col.toUpperCase().charCodeAt(0) - 65;
          const rr = parseInt(row, 10) - 1;
          const ev = evalCell(sheet, rr, cc, nextSeen);
          return String(typeof ev.num === 'number' && Number.isFinite(ev.num) ? ev.num : 0);
        });

        // Tokenize & parse arithmetic safely (+ - * / parentheses)
        const tokens = expr.match(/\d+(?:\.\d+)?|[+\-*/()]/g);
        if (!tokens || tokens.join('') !== expr.replace(/\s+/g, '')) return { value: '#VALUE!', num: null, error: '#VALUE!' };
        let pos = 0;
        const parseExpr = () => {
          let v = parseTerm();
          while (tokens[pos] === '+' || tokens[pos] === '-') {
            const op = tokens[pos++];
            const rhs = parseTerm();
            v = op === '+' ? v + rhs : v - rhs;
          }
          return v;
        };
        const parseTerm = () => {
          let v = parseFactor();
          while (tokens[pos] === '*' || tokens[pos] === '/') {
            const op = tokens[pos++];
            const rhs = parseFactor();
            if (op === '/' && rhs === 0) return 0;
            v = op === '*' ? v * rhs : v / rhs;
          }
          return v;
        };
        const parseFactor = () => {
          if (tokens[pos] === '+') { pos++; return parseFactor(); }
          if (tokens[pos] === '-') { pos++; return -parseFactor(); }
          if (tokens[pos] === '(') {
            pos++;
            const v = parseExpr();
            if (tokens[pos] === ')') pos++;
            return v;
          }
          const num = Number(tokens[pos++]);
          if (!Number.isFinite(num)) throw new Error('NaN');
          return num;
        };
        const res = parseExpr();
        if (pos !== tokens.length || !Number.isFinite(res)) return { value: '#VALUE!', num: null, error: '#VALUE!' };
        return { value: res, num: res };
      } catch {
        return { value: '#VALUE!', num: null, error: '#VALUE!' };
      }
    }

    function formatValue(val, fmt, customFmt) {
      if (val === '' || val === null || val === undefined) return '';
      if (typeof val === 'string') return val;
      const f = customFmt || fmt || 'int';
      if (f === 'currency') return '$' + Math.round(val).toLocaleString('en-US');
      if (f === 'currency2') return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      if (f === 'percent') return (val * 100).toFixed(1) + '%';
      if (f === 'x') return val.toFixed(2) + 'x';
      if (f === 'variance') return (val >= 0 ? '+$' : '-$') + Math.abs(Math.round(val)).toLocaleString('en-US');
      if (f === 'number') return val.toLocaleString('en-US', { maximumFractionDigits: 2 });
      return Math.round(val).toLocaleString('en-US');
    }

    // Header bar controls (Undo, Redo, Chart toggle, Reset)
    const undoBtn = button(controls, 'Undo (Cmd+Z)', () => undoRedo(true), 'undo');
    const redoBtn = button(controls, 'Redo (Cmd+Shift+Z)', () => undoRedo(false), 'undo', '', 'xl-redo');
    const chartToggleBtn = button(
      controls,
      'Toggle live chart',
      () => {
        s.showChart = !s.showChart;
        renderAll();
      },
      'layers',
      'Chart',
      'xl-head-pill'
    );
    button(
      controls,
      'Reset workbook',
      () => {
        const fresh = makeDefaultWorkbook();
        Object.assign(s, fresh);
        renderAll();
      },
      '',
      'Reset',
      'xl-head-pill'
    );

    const app = box(viewer, 'xl-app');
    const ribbonTabs = box(app, 'xl-rtabs');
    const ribbonBar = box(app, 'xl-ribbon');
    const fbar = box(app, 'xl-fbar');
    const nameBox = box(fbar, 'xl-namebox', 'E2');
    const fxGlyph = el('span', 'xl-fx', 'ƒx');
    const formulaInput = el('input', 'xl-finput');
    formulaInput.type = 'text';
    formulaInput.spellcheck = false;
    formulaInput.setAttribute('aria-label', 'Formula bar');
    fbar.append(fxGlyph, formulaInput);

    const body = box(app, 'xl-body');
    const gridWrap = box(body, 'xl-grid-wrap');
    const chartPane = box(body, 'xl-chart-pane');

    const sheetBar = box(app, 'xl-sheets');
    const statusBar = box(app, 'xl-status');

    let editingInline = null;
    let chartHoverIdx = -1;

    function commitFormulaBar() {
      const sheet = curSheet();
      const { r, c } = s.sel;
      if (r < 1 || r > sheet.rows.length + 1 || c >= sheet.headers.length) return;
      const prev = rawCell(sheet, r, c);
      const next = formulaInput.value.trim();
      if (next !== prev) {
        snapshot();
        setRawCell(sheet, r, c, next);
        renderAll();
      }
    }

    formulaInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitFormulaBar();
        s.sel.r = Math.min(curSheet().rows.length + 1, s.sel.r + 1);
        renderAll();
        gridWrap.focus({ preventScroll: true });
      } else if (e.key === 'Escape') {
        e.preventDefault();
        formulaInput.value = rawCell(curSheet(), s.sel.r, s.sel.c);
        gridWrap.focus({ preventScroll: true });
      }
    });
    formulaInput.addEventListener('blur', commitFormulaBar);

    function toggleCellStyle(prop, value) {
      const k = styleKey(s.activeSheet, s.sel.r, s.sel.c);
      snapshot();
      const st = (s.styles[k] ??= {});
      if (typeof value === 'boolean') st[prop] = !st[prop];
      else st[prop] = st[prop] === value ? undefined : value;
      renderAll();
    }

    function addRow() {
      const sheet = curSheet();
      if (sheet.rows.length >= 12) return;
      snapshot();
      const nextRowNum = sheet.rows.length + 2;
      sheet.rows.push(sheet.newRow(nextRowNum));
      rebuildTotals(sheet);
      s.sel = { r: sheet.rows.length, c: 0 };
      renderAll();
    }

    function removeRow() {
      const sheet = curSheet();
      if (sheet.rows.length <= 2) return;
      snapshot();
      const delIdx = s.sel.r >= 1 && s.sel.r <= sheet.rows.length ? s.sel.r - 1 : sheet.rows.length - 1;
      sheet.rows.splice(delIdx, 1);
      // Re-index row formulas cleanly on remaining rows
      sheet.rows.forEach((row, idx) => {
        const rn = idx + 2;
        if (sheet.name === 'Campaigns') {
          if (String(row[5]).startsWith('=B')) row[5] = `=B${rn}/C${rn}`;
          if (String(row[6]).startsWith('=E')) row[6] = `=E${rn}/B${rn}`;
        } else if (sheet.name === 'Roastery') {
          if (String(row[4]).startsWith('=B')) row[4] = `=B${rn}*C${rn}`;
          if (String(row[5]).startsWith('=(C')) row[5] = `=(C${rn}-D${rn})/C${rn}`;
        } else if (sheet.name === 'Budget') {
          if (String(row[4]).startsWith('=C')) row[4] = `=C${rn}-D${rn}`;
        }
      });
      rebuildTotals(sheet);
      s.sel.r = clamp(s.sel.r, 1, sheet.rows.length);
      renderAll();
    }

    function sortSheet(desc = true) {
      const sheet = curSheet();
      const col = clamp(s.sel.c, 0, sheet.headers.length - 1);
      snapshot();
      const keyed = sheet.rows.map((row, idx) => {
        const ev = evalCell(sheet, idx + 1, col);
        return { row, val: ev.num !== null ? ev.num : String(ev.value).toLowerCase() };
      });
      keyed.sort((a, b) => {
        if (typeof a.val === 'number' && typeof b.val === 'number') return desc ? b.val - a.val : a.val - b.val;
        return desc ? String(b.val).localeCompare(String(a.val)) : String(a.val).localeCompare(String(b.val));
      });
      sheet.rows = keyed.map((k) => k.row);
      sheet.rows.forEach((row, idx) => {
        const rn = idx + 2;
        if (sheet.name === 'Campaigns') {
          if (String(row[5]).startsWith('=B')) row[5] = `=B${rn}/C${rn}`;
          if (String(row[6]).startsWith('=E')) row[6] = `=E${rn}/B${rn}`;
        } else if (sheet.name === 'Roastery') {
          if (String(row[4]).startsWith('=B')) row[4] = `=B${rn}*C${rn}`;
          if (String(row[5]).startsWith('=(C')) row[5] = `=(C${rn}-D${rn})/C${rn}`;
        } else if (sheet.name === 'Budget') {
          if (String(row[4]).startsWith('=C')) row[4] = `=C${rn}-D${rn}`;
        }
      });
      rebuildTotals(sheet);
      renderAll();
    }

    function insertQuickFormula(fnName) {
      const sheet = curSheet();
      const c = clamp(s.sel.c, 1, sheet.headers.length - 1);
      const col = colLetter(c);
      const lastDataRow = sheet.rows.length + 1;
      snapshot();
      s.sel = { r: sheet.rows.length + 1, c };
      sheet.totals[c] = `=${fnName}(${col}2:${col}${lastDataRow})`;
      renderAll();
    }

    function renderRibbon() {
      ribbonTabs.replaceChildren();
      for (const name of ['Home', 'Insert', 'Formulas', 'View']) {
        const b = el('button', 'xl-rtab' + (s.ribbon === name ? ' is-on' : ''), name);
        b.type = 'button';
        b.setAttribute('aria-pressed', String(s.ribbon === name));
        b.onclick = () => {
          s.ribbon = name;
          renderRibbon();
        };
        ribbonTabs.append(b);
      }
      const badge = el('span', 'xl-saved', 'AutoSave On');
      ribbonTabs.append(badge);

      ribbonBar.replaceChildren();
      const st = s.styles[styleKey(s.activeSheet, s.sel.r, s.sel.c)] || {};

      if (s.ribbon === 'Home') {
        const g1 = box(ribbonBar, 'xl-rgroup');
        const bBold = xlBtn(g1, 'Bold (Cmd+B)', () => toggleCellStyle('bold', true), '', 'B', 'xl-fmt-b');
        const bItal = xlBtn(g1, 'Italic (Cmd+I)', () => toggleCellStyle('italic', true), '', 'I', 'xl-fmt-i');
        press(bBold, Boolean(st.bold));
        press(bItal, Boolean(st.italic));

        const g2 = box(ribbonBar, 'xl-rgroup');
        for (const [al, d] of [
          ['left', 'M4 6h16M4 12h10M4 18h14'],
          ['center', 'M4 6h16M7 12h10M5 18h14'],
          ['right', 'M4 6h16M10 12h10M6 18h14']
        ]) {
          const ab = xlBtn(g2, 'Align ' + al, () => toggleCellStyle('align', al), d);
          press(ab, st.align === al);
        }

        const g3 = box(ribbonBar, 'xl-rgroup');
        for (const [fmt, txt, lbl] of [
          ['currency', '$', 'Currency format'],
          ['percent', '%', 'Percent format'],
          ['number', '0.0', 'Decimal format']
        ]) {
          const fb = xlBtn(g3, lbl, () => toggleCellStyle('fmt', fmt), '', txt);
          press(fb, st.fmt === fmt);
        }

        const g4 = box(ribbonBar, 'xl-rgroup');
        const barsBtn = xlBtn(
          g4,
          'Toggle conditional data bars',
          () => {
            s.showBars = !s.showBars;
            renderAll();
          },
          'M4 18h16M6 14h6M6 10h11M6 6h8',
          'Data Bars'
        );
        press(barsBtn, s.showBars);
        xlBtn(g4, 'Sort high to low', () => sortSheet(true), 'M12 5v14M7 14l5 5 5-5', 'Sort');

        const g5 = box(ribbonBar, 'xl-rgroup');
        xlBtn(g5, 'Insert row', addRow, 'M12 5v14M5 12h14', 'Row');
        xlBtn(g5, 'Delete row', removeRow, 'M5 12h14', 'Delete');
      } else if (s.ribbon === 'Insert') {
        const g1 = box(ribbonBar, 'xl-rgroup');
        for (const [type, label, d] of [
          ['column', 'Column Chart', 'M5 19V11M10 19V6M15 19V13M20 19V9'],
          ['bar', 'Bar Chart', 'M4 7h12M4 12h16M4 17h9'],
          ['donut', 'Mix Donut', 'M12 3a9 9 0 1 0 9 9M12 3v9h9']
        ]) {
          const cb = xlBtn(
            g1,
            label,
            () => {
              s.showChart = true;
              s.chartType = type;
              renderAll();
            },
            d,
            label
          );
          press(cb, s.showChart && s.chartType === type);
        }
        const g2 = box(ribbonBar, 'xl-rgroup');
        xlBtn(g2, 'Insert table row', addRow, 'M12 5v14M5 12h14', 'Add Row');
      } else if (s.ribbon === 'Formulas') {
        const g1 = box(ribbonBar, 'xl-rgroup');
        for (const fn of ['SUM', 'AVERAGE', 'MAX', 'MIN']) {
          xlBtn(g1, `Set total row to =${fn}()`, () => insertQuickFormula(fn), '', 'Σ ' + fn);
        }
        const g2 = box(ribbonBar, 'xl-rgroup');
        const showF = xlBtn(
          g2,
          'Show raw formulas in cells',
          () => {
            s.showFormulas = !s.showFormulas;
            renderAll();
          },
          'M8 7l-4 5 4 5M16 7l4 5-4 5M13 5l-2 14',
          'Show Formulas'
        );
        press(showF, s.showFormulas);
      } else {
        const g1 = box(ribbonBar, 'xl-rgroup');
        const bGrid = xlBtn(g1, 'Toggle gridlines', () => { s.showGrid = !s.showGrid; renderAll(); }, 'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18', 'Gridlines');
        const bFbar = xlBtn(g1, 'Toggle formula bar', () => { s.showFormulaBar = !s.showFormulaBar; renderAll(); }, 'M4 7h16M4 12h16M4 17h10', 'Formula Bar');
        const bHead = xlBtn(g1, 'Toggle headings', () => { s.showHeadings = !s.showHeadings; renderAll(); }, 'M4 4h16v5H4zM4 9v11M9 9v11', 'Headings');
        press(bGrid, s.showGrid);
        press(bFbar, s.showFormulaBar);
        press(bHead, s.showHeadings);

        const g2 = box(ribbonBar, 'xl-rgroup');
        for (const z of [85, 100, 115]) {
          const zb = xlBtn(g2, `Zoom ${z}%`, () => { s.zoom = z; renderAll(); }, '', z + '%');
          press(zb, s.zoom === z);
        }
      }
    }

    function beginInlineEdit(td, r, c, seedChar = null) {
      const sheet = curSheet();
      if (r < 1 || r > sheet.rows.length + 1 || c >= sheet.headers.length) return;
      if (editingInline) editingInline.finish(true);
      const orig = rawCell(sheet, r, c);
      const inp = el('input', 'xl-cell-edit');
      inp.type = 'text';
      inp.spellcheck = false;
      inp.value = seedChar !== null ? seedChar : orig;
      inp.setAttribute('aria-label', 'Edit ' + cellRef(r, c));
      td.replaceChildren(inp);
      inp.focus();
      if (seedChar === null) inp.select();

      let done = false;
      const finish = (save, move = null) => {
        if (done) return;
        done = true;
        editingInline = null;
        if (save) {
          const val = inp.value.trim();
          if (val !== orig) {
            snapshot();
            setRawCell(sheet, r, c, val);
          }
        }
        if (move === 'down') s.sel.r = Math.min(sheet.rows.length + 1, s.sel.r + 1);
        else if (move === 'right') s.sel.c = Math.min(sheet.headers.length - 1, s.sel.c + 1);
        else if (move === 'left') s.sel.c = Math.max(0, s.sel.c - 1);
        renderAll();
        gridWrap.focus({ preventScroll: true });
      };

      editingInline = { finish };
      inp.addEventListener('input', () => {
        formulaInput.value = inp.value;
      });
      inp.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') { e.preventDefault(); finish(true, 'down'); }
        else if (e.key === 'Tab') { e.preventDefault(); finish(true, e.shiftKey ? 'left' : 'right'); }
        else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
      });
      inp.addEventListener('blur', () => finish(true));
    }

    function renderGrid() {
      const sheet = curSheet();
      const totalDataRows = sheet.rows.length + 2; // header + data + total
      const extraCols = winCtx.expanded ? Math.max(2, 9 - sheet.headers.length) : Math.max(0, 7 - sheet.headers.length);
      const extraRows = winCtx.expanded ? Math.max(7, 15 - totalDataRows) : 4;
      const colCount = sheet.headers.length + extraCols;
      const rowCount = totalDataRows + extraRows;

      gridWrap.replaceChildren();
      gridWrap.classList.toggle('no-grid', !s.showGrid);
      gridWrap.classList.toggle('no-heads', !s.showHeadings);
      gridWrap.tabIndex = 0;

      // Pre-evaluate bar column max for live Excel conditional data bars
      const barVals = sheet.rows.map((_, i) => evalCell(sheet, i + 1, sheet.barCol).num || 0);
      const barMax = Math.max(1, ...barVals);

      const table = el('table', 'xl-table');
      table.style.fontSize = (11.5 * (s.zoom / 100)).toFixed(2) + 'px';

      const cg = document.createElement('colgroup');
      if (s.showHeadings) {
        const rhCol = document.createElement('col');
        rhCol.style.width = '32px';
        cg.append(rhCol);
      }
      for (let c = 0; c < colCount; c++) {
        const col = document.createElement('col');
        const baseW = (sheet.colWidths && sheet.colWidths[c]) || 68;
        col.style.width = Math.round(baseW * (s.zoom / 100)) + 'px';
        cg.append(col);
      }
      table.append(cg);

      if (s.showHeadings) {
        const thead = document.createElement('thead');
        const hr = thead.insertRow();
        const corner = el('th', 'xl-corner');
        corner.title = 'Select worksheet';
        hr.append(corner);
        for (let c = 0; c < colCount; c++) {
          const th = el('th', 'xl-col-h' + (s.sel.c === c ? ' is-hi' : ''), colLetter(c));
          if (c < sheet.headers.length) {
            th.title = `Column ${colLetter(c)} - click to sort`;
            th.onclick = () => {
              s.sel.c = c;
              sortSheet(true);
            };
          }
          hr.append(th);
        }
        table.append(thead);
      }

      const tbody = document.createElement('tbody');
      for (let r = 0; r < rowCount; r++) {
        const tr = tbody.insertRow();
        const isHeaderRow = r === 0;
        const isTotalRow = r === sheet.rows.length + 1;
        const isDataRow = r >= 1 && r <= sheet.rows.length;
        if (isHeaderRow) tr.className = 'xl-r-head';
        if (isTotalRow) tr.className = 'xl-r-total';

        if (s.showHeadings) {
          const rh = el('th', 'xl-row-h' + (s.sel.r === r ? ' is-hi' : ''), String(r + 1));
          tr.append(rh);
        }

        for (let c = 0; c < colCount; c++) {
          const td = el('td', 'xl-cell');
          const inTable = c < sheet.headers.length && r <= sheet.rows.length + 1;
          const isSel = s.sel.r === r && s.sel.c === c;
          if (isSel) td.classList.add('is-sel');
          if (!inTable) td.classList.add('is-empty');

          if (inTable) {
            const raw = rawCell(sheet, r, c);
            const ev = evalCell(sheet, r, c);
            const fmt = sheet.formats[c];
            const st = s.styles[styleKey(s.activeSheet, r, c)] || {};
            const isNumeric = fmt !== 'text' && !isHeaderRow;
            if (isNumeric) td.classList.add('is-num');
            if (st.bold) td.style.fontWeight = '700';
            if (st.italic) td.style.fontStyle = 'italic';
            if (st.align) td.style.textAlign = st.align;

            if (s.showFormulas && String(raw).startsWith('=')) {
              td.classList.add('is-formula-raw');
              td.textContent = raw;
            } else if (isHeaderRow) {
              td.textContent = raw;
            } else {
              td.textContent = formatValue(ev.value, fmt, st.fmt);
              if (ev.error) td.classList.add('is-err');
            }

            // Conditional Excel Data Bar on primary KPI column
            if (s.showBars && isDataRow && c === sheet.barCol && typeof ev.num === 'number' && ev.num > 0) {
              const pct = clamp((ev.num / barMax) * 92, 6, 92).toFixed(1);
              td.style.setProperty('--bar', pct + '%');
              td.classList.add('has-bar');
            }

            // Semantic ROAS / Variance pill tinting
            if (isDataRow && fmt === 'x' && typeof ev.num === 'number') {
              td.classList.add(ev.num >= 5 ? 'is-good' : ev.num >= 4.5 ? 'is-mid' : 'is-warn');
            }
            if ((isDataRow || isTotalRow) && fmt === 'variance' && typeof ev.num === 'number') {
              td.classList.add(ev.num >= 0 ? 'is-good' : 'is-warn');
            }

            td.onpointerdown = (e) => {
              if (e.button !== 0) return;
              if (editingInline) editingInline.finish(true);
              s.sel = { r, c };
              renderAll();
              gridWrap.focus({ preventScroll: true });
            };
            td.ondblclick = () => {
              if (!isHeaderRow) beginInlineEdit(td, r, c);
            };
          } else {
            td.onpointerdown = (e) => {
              if (e.button !== 0) return;
              if (editingInline) editingInline.finish(true);
              s.sel = { r, c };
              renderAll();
              gridWrap.focus({ preventScroll: true });
            };
          }

          if (isSel) {
            const handle = el('i', 'xl-handle');
            handle.setAttribute('aria-hidden', 'true');
            td.append(handle);
          }
          tr.append(td);
        }
      }
      table.append(tbody);
      gridWrap.append(table);
    }

    function renderChart() {
      chartPane.hidden = !s.showChart;
      if (!s.showChart) return;
      const sheet = curSheet();
      chartPane.replaceChildren();

      const head = box(chartPane, 'xl-chart-head');
      head.append(el('b', '', sheet.chartTitle));
      const switcher = box(head, 'xl-chart-sw');
      for (const [type, label] of [
        ['column', 'Col'],
        ['bar', 'Bar'],
        ['donut', 'Mix']
      ]) {
        const b = el('button', 'xl-csw' + (s.chartType === type ? ' is-on' : ''), label);
        b.type = 'button';
        b.onclick = () => {
          s.chartType = type;
          renderChart();
          renderRibbon();
        };
        switcher.append(b);
      }

      const items = sheet.rows.map((row, idx) => ({
        label: String(row[sheet.chartLabelCol] || 'Row ' + (idx + 2)),
        val: Math.max(0, evalCell(sheet, idx + 1, sheet.chartValueCol).num || 0)
      }));
      const total = items.reduce((a, b) => a + b.val, 0) || 1;
      const dark = document.documentElement.dataset.theme !== 'light';
      const palette = ['#107c41', '#1a9c57', '#2eb872', '#4cc98a', '#0d6535', '#74d8a4', '#0b512a', '#93e4ba'];

      const read = box(chartPane, 'xl-chart-read');
      const stage = box(chartPane, 'xl-chart-stage');
      const cv = surface(640, 380);
      cv.className = 'xl-chart-cv';
      const c = cv.getContext('2d');
      stage.append(cv);

      const draw = () => {
        const W = cv.width,
          H = cv.height;
        c.clearRect(0, 0, W, H);
        const ink = dark ? '#e4ece7' : '#1b2420';
        const sub = dark ? '#90a399' : '#5e6e66';
        const grid = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
        const hi = chartHoverIdx >= 0 && chartHoverIdx < items.length ? chartHoverIdx : -1;

        if (hi >= 0) {
          const it = items[hi];
          const share = ((it.val / total) * 100).toFixed(1) + '%';
          read.textContent = `${it.label}  ·  ${formatValue(it.val, sheet.formats[sheet.chartValueCol])}  (${share})`;
        } else {
          read.textContent = `Total ${formatValue(total, sheet.formats[sheet.chartValueCol])}  ·  ${items.length} items`;
        }

        if (s.chartType === 'column') {
          const padL = 18, padR = 18, padT = 32, padB = 48;
          const cw = W - padL - padR, ch = H - padT - padB;
          const maxV = Math.max(1, ...items.map((i) => i.val)) * 1.15;
          for (let g = 0; g <= 4; g++) {
            const y = padT + (ch * g) / 4;
            paintRect(c, padL, y, cw, 1, grid);
          }
          const slot = cw / Math.max(1, items.length);
          const bw = Math.min(54, slot * 0.56);
          items.forEach((it, i) => {
            const bh = (it.val / maxV) * ch;
            const x = padL + i * slot + (slot - bw) / 2;
            const y = padT + ch - bh;
            const col = hi === i ? '#23b26d' : palette[i % palette.length];
            c.globalAlpha = hi >= 0 && hi !== i ? 0.45 : 1;
            paintRect(c, x, y, bw, Math.max(3, bh), col, [8, 8, 2, 2]);
            c.globalAlpha = 1;
            c.textAlign = 'center';
            words(c, it.label.split(' ')[0].slice(0, 6), x + bw / 2, H - 14, 18, hi === i ? ink : sub, hi === i ? 600 : 500);
            if (hi === i || items.length <= 6) {
              words(c, formatValue(it.val, sheet.formats[sheet.chartValueCol]), x + bw / 2, Math.max(20, y - 9), 15, hi === i ? ink : sub, 600);
            }
          });
          c.textAlign = 'left';
        } else if (s.chartType === 'bar') {
          const padL = 136, padR = 78, padT = 20, padB = 20;
          const cw = W - padL - padR, ch = H - padT - padB;
          const maxV = Math.max(1, ...items.map((i) => i.val)) * 1.08;
          const slot = ch / Math.max(1, items.length);
          const bh = Math.min(34, slot * 0.56);
          items.forEach((it, i) => {
            const bw = (it.val / maxV) * cw;
            const y = padT + i * slot + (slot - bh) / 2;
            c.globalAlpha = hi >= 0 && hi !== i ? 0.42 : 1;
            paintRect(c, padL, y, Math.max(4, bw), bh, hi === i ? '#23b26d' : palette[i % palette.length], 6);
            c.globalAlpha = 1;
            c.textAlign = 'right';
            words(c, it.label.slice(0, 14), padL - 12, y + bh * 0.72, 17, hi === i ? ink : sub, hi === i ? 600 : 500);
            c.textAlign = 'left';
            words(c, formatValue(it.val, sheet.formats[sheet.chartValueCol]), padL + bw + 10, y + bh * 0.72, 16, ink, 600);
          });
        } else {
          const cx = W * 0.5, cy = H * 0.48, rOut = 148, rIn = 84;
          let ang = -Math.PI / 2;
          items.forEach((it, i) => {
            const sweep = (it.val / total) * tau;
            const grow = hi === i ? 9 : 0;
            c.beginPath();
            c.arc(cx, cy, rOut + grow, ang, ang + sweep - 0.025);
            c.arc(cx, cy, rIn, ang + sweep - 0.025, ang, true);
            c.closePath();
            c.globalAlpha = hi >= 0 && hi !== i ? 0.45 : 1;
            c.fillStyle = palette[i % palette.length];
            c.fill();
            c.globalAlpha = 1;
            ang += sweep;
          });
          c.textAlign = 'center';
          const centerVal = hi >= 0 ? items[hi].val : total;
          const centerLbl = hi >= 0 ? items[hi].label.slice(0, 14) : 'Total';
          words(c, formatValue(centerVal, sheet.formats[sheet.chartValueCol]), cx, cy + 2, 26, ink, 700);
          words(c, centerLbl, cx, cy + 26, 16, sub, 500);
          c.textAlign = 'left';
        }
      };

      cv.onpointermove = (e) => {
        const rect = cv.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * cv.width;
        const y = ((e.clientY - rect.top) / rect.height) * cv.height;
        let next = -1;
        if (s.chartType === 'column') {
          const slot = (cv.width - 44) / Math.max(1, items.length);
          const idx = Math.floor((x - 24) / slot);
          if (idx >= 0 && idx < items.length) next = idx;
        } else if (s.chartType === 'bar') {
          const slot = (cv.height - 40) / Math.max(1, items.length);
          const idx = Math.floor((y - 20) / slot);
          if (idx >= 0 && idx < items.length) next = idx;
        } else {
          const dx = x - cv.width * 0.5, dy = y - cv.height * 0.48;
          const dist = Math.hypot(dx, dy);
          if (dist >= 76 && dist <= 165) {
            let a = Math.atan2(dy, dx) + Math.PI / 2;
            if (a < 0) a += tau;
            let acc = 0;
            for (let i = 0; i < items.length; i++) {
              acc += (items[i].val / total) * tau;
              if (a <= acc) { next = i; break; }
            }
          }
        }
        if (next !== chartHoverIdx) {
          chartHoverIdx = next;
          draw();
        }
      };
      cv.onpointerleave = () => {
        if (chartHoverIdx !== -1) {
          chartHoverIdx = -1;
          draw();
        }
      };
      draw();

      const kpis = box(chartPane, 'xl-chart-kpis');
      const sorted = [...items].sort((a, b) => b.val - a.val);
      const topItem = sorted[0];
      const avg = total / Math.max(1, items.length);
      for (const [k, v] of [
        ['Top performer', topItem ? topItem.label : '-'],
        ['Average', formatValue(avg, sheet.formats[sheet.chartValueCol])]
      ]) {
        const card = box(kpis, 'xl-kpi');
        card.append(el('span', '', k), el('strong', '', v));
      }
    }

    function renderSheetsAndStatus() {
      const sheet = curSheet();
      sheetBar.replaceChildren();
      const tabsWrap = box(sheetBar, 'xl-stabs');
      s.sheets.forEach((sh, i) => {
        const b = el('button', 'xl-stab' + (i === s.activeSheet ? ' is-on' : ''), sh.name);
        b.type = 'button';
        b.setAttribute('aria-pressed', String(i === s.activeSheet));
        b.onclick = () => {
          if (editingInline) editingInline.finish(true);
          s.activeSheet = i;
          s.sel = { r: 1, c: Math.min(sh.headers.length - 1, sh.chartValueCol) };
          chartHoverIdx = -1;
          renderAll();
        };
        tabsWrap.append(b);
      });
      const addBtn = xlBtn(tabsWrap, 'Add row to sheet', addRow, 'M12 5v14M5 12h14', '', 'xl-add-row');
      addBtn.title = 'Add new row';

      // Authentic Excel Status Bar with live column Average / Count / Sum + Zoom controls
      statusBar.replaceChildren();
      const left = box(statusBar, 'xl-st-left');
      left.append(el('span', 'xl-st-mode', editingInline ? 'Enter' : 'Ready'));

      const colNums = [];
      const activeCol = clamp(s.sel.c, 0, sheet.headers.length - 1);
      for (let r = 1; r <= sheet.rows.length; r++) {
        const ev = evalCell(sheet, r, activeCol);
        if (typeof ev.num === 'number' && Number.isFinite(ev.num)) colNums.push(ev.num);
      }
      const metrics = box(statusBar, 'xl-st-metrics');
      if (colNums.length) {
        const sum = colNums.reduce((a, b) => a + b, 0);
        const avg = sum / colNums.length;
        const fmt = sheet.formats[activeCol];
        metrics.append(
          el('span', '', 'Average: ' + formatValue(avg, fmt)),
          el('span', '', 'Count: ' + colNums.length),
          el('span', '', 'Sum: ' + formatValue(sum, fmt))
        );
      } else {
        metrics.append(el('span', '', 'Count: ' + sheet.rows.length));
      }

      const right = box(statusBar, 'xl-st-right');
      xlBtn(right, 'Zoom out', () => { s.zoom = clamp(s.zoom - 10, 80, 120); renderAll(); }, 'M5 12h14', '', 'xl-zbtn');
      right.append(el('span', 'xl-zpct', s.zoom + '%'));
      xlBtn(right, 'Zoom in', () => { s.zoom = clamp(s.zoom + 10, 80, 120); renderAll(); }, 'M12 5v14M5 12h14', '', 'xl-zbtn');
    }

    function renderAll() {
      const sheet = curSheet();
      const { r, c } = s.sel;
      title.lastChild.textContent = sheet.name + '.xlsx';
      fbar.hidden = !s.showFormulaBar;
      nameBox.textContent = cellRef(r, c);
      formulaInput.value = rawCell(sheet, r, c);
      undoBtn.disabled = !s.past.length;
      redoBtn.disabled = !s.future.length;
      press(chartToggleBtn, s.showChart);
      renderRibbon();
      renderGrid();
      renderChart();
      renderSheetsAndStatus();
    }

    function onKey(e) {
      if (e.target === formulaInput || editingInline) return;
      const sheet = curSheet();
      const cmd = e.metaKey || e.ctrlKey;
      if (cmd && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undoRedo(!e.shiftKey);
        return;
      }
      if (cmd && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleCellStyle('bold', true);
        return;
      }
      if (cmd && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        toggleCellStyle('italic', true);
        return;
      }
      const maxR = sheet.rows.length + 1;
      const maxC = sheet.headers.length - 1;
      if (e.key === 'ArrowDown') { e.preventDefault(); s.sel.r = Math.min(maxR, s.sel.r + 1); renderAll(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); s.sel.r = Math.max(0, s.sel.r - 1); renderAll(); }
      else if (e.key === 'ArrowRight' || e.key === 'Tab') { e.preventDefault(); s.sel.c = Math.min(maxC, s.sel.c + 1); renderAll(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); s.sel.c = Math.max(0, s.sel.c - 1); renderAll(); }
      else if (e.key === 'Enter' || e.key === 'F2') {
        e.preventDefault();
        const td = gridWrap.querySelector('.xl-cell.is-sel');
        if (td && s.sel.r >= 1) beginInlineEdit(td, s.sel.r, s.sel.c);
      } else if (e.key.length === 1 && !cmd && !e.altKey && s.sel.r >= 1 && s.sel.c <= maxC) {
        const td = gridWrap.querySelector('.xl-cell.is-sel');
        if (td) {
          e.preventDefault();
          beginInlineEdit(td, s.sel.r, s.sel.c, e.key);
        }
      }
    }

    let lastExpanded = winCtx.expanded;
    const themeObs = new MutationObserver(() => renderChart());
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const resizeObs = new ResizeObserver(() => {
      if (winCtx.expanded !== lastExpanded) {
        lastExpanded = winCtx.expanded;
        renderGrid();
      }
    });
    resizeObs.observe(viewer);

    panel.addEventListener('keydown', onKey);
    setEsc(() => {
      if (editingInline) {
        editingInline.finish(false);
        return true;
      }
      return false;
    });
    setCleanup(() => {
      themeObs.disconnect();
      resizeObs.disconnect();
      panel.removeEventListener('keydown', onKey);
    });
    renderAll();
  }
  function analytics(winCtx) {
    const { panel, viewer, controls, title, setCleanup, setEsc } = winCtx;
    const gaIco = (d) =>
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
      d +
      '"/></svg>';
    const gaMarkSvg =
      '<svg class="ga-mark" viewBox="0 0 24 24" aria-hidden="true">' +
      '<rect x="16.5" y="3.5" width="4.5" height="17" rx="2.25" fill="#F9AB00"/>' +
      '<rect x="9.75" y="9.5" width="4.5" height="11" rx="2.25" fill="#E37400"/>' +
      '<circle cx="5.25" cy="18.25" r="2.25" fill="#E37400"/>' +
      '</svg>';

    // 28-day realistic GA4 telemetry for shafaex.com (recent 7 / 14 / 28 slices + prior comparison period).
    const dates28 = [
      'Dec 18', 'Dec 19', 'Dec 20', 'Dec 21', 'Dec 22', 'Dec 23', 'Dec 24',
      'Dec 25', 'Dec 26', 'Dec 27', 'Dec 28', 'Dec 29', 'Dec 30', 'Dec 31',
      'Jan 1', 'Jan 2', 'Jan 3', 'Jan 4', 'Jan 5', 'Jan 6', 'Jan 7',
      'Jan 8', 'Jan 9', 'Jan 10', 'Jan 11', 'Jan 12', 'Jan 13', 'Jan 14'
    ];
    const metricDefs = {
      users: {
        label: 'Active users',
        unit: 'active users',
        mode: 'sum',
        series: [
          412, 438, 465, 398, 486, 520, 495,
          442, 518, 562, 604, 588, 634, 612,
          571, 752, 684, 608, 792, 1012, 980,
          842, 794, 968, 1124, 946, 1176, 1290
        ],
        prior: [
          365, 390, 410, 372, 428, 446, 430,
          405, 452, 488, 512, 504, 535, 520,
          508, 622, 594, 540, 670, 814, 792,
          738, 704, 826, 940, 832, 996, 1084
        ]
      },
      newUsers: {
        label: 'New users',
        unit: 'new users',
        mode: 'sum',
        series: [
          304, 326, 344, 290, 362, 390, 368,
          324, 386, 418, 454, 442, 476, 458,
          430, 568, 512, 454, 598, 764, 742,
          632, 598, 734, 856, 718, 892, 978
        ],
        prior: [
          278, 296, 312, 276, 324, 342, 328,
          304, 346, 372, 396, 388, 410, 402,
          390, 482, 456, 412, 516, 632, 618,
          566, 542, 640, 728, 644, 768, 834
        ]
      },
      events: {
        label: 'Event count',
        unit: 'events',
        mode: 'sum',
        series: [
          1640, 1785, 1910, 1590, 1980, 2140, 2020,
          1790, 2120, 2340, 2520, 2410, 2680, 2590,
          2430, 3160, 2890, 2540, 3380, 4290, 4110,
          3620, 3410, 4180, 4890, 4120, 5140, 5680
        ],
        prior: [
          1410, 1520, 1605, 1420, 1680, 1765, 1690,
          1580, 1790, 1940, 2060, 2010, 2180, 2110,
          2040, 2560, 2420, 2180, 2780, 3420, 3310,
          3020, 2890, 3440, 3980, 3490, 4210, 4640
        ]
      },
      engagement: {
        label: 'Avg. engagement',
        unit: 'avg. time',
        mode: 'time',
        series: [
          118, 121, 124, 116, 127, 130, 126,
          122, 128, 131, 135, 132, 136, 134,
          129, 138, 134, 131, 141, 146, 143,
          139, 137, 144, 149, 142, 151, 154
        ],
        prior: [
          112, 114, 116, 111, 118, 121, 119,
          116, 120, 122, 125, 123, 126, 124,
          121, 128, 126, 124, 130, 134, 132,
          129, 128, 133, 136, 132, 138, 141
        ]
      }
    };

    const channelData = [
      { id: 'Organic Search', color: '#1a73e8', darkColor: '#8ab4f8', share: 0.43, engRate: 74.2, avgSec: 158, convRate: 0.048 },
      { id: 'Direct', color: '#12b5cb', darkColor: '#78d9ec', share: 0.27, engRate: 68.5, avgSec: 136, convRate: 0.041 },
      { id: 'Social', color: '#9334e6', darkColor: '#c58af9', share: 0.16, engRate: 63.8, avgSec: 112, convRate: 0.032 },
      { id: 'Referral', color: '#e37400', darkColor: '#fdd663', share: 0.09, engRate: 79.4, avgSec: 174, convRate: 0.064 },
      { id: 'Email', color: '#1e8e3e', darkColor: '#81c995', share: 0.05, engRate: 82.1, avgSec: 191, convRate: 0.079 }
    ];

    const pageBase = [
      { path: '/', title: 'Shafayat Uddin - Portfolio', cat: 'Portfolio', share: 0.31, engSec: 148, bounce: 24.1, conv: 0.044, topSrc: 'Organic Search', scroll: 82, desktop: 64 },
      { path: '/projects', title: 'Selected Work & Case Studies', cat: 'Portfolio', share: 0.24, engSec: 186, bounce: 18.4, conv: 0.062, topSrc: 'Organic Search', scroll: 89, desktop: 71 },
      { path: '/about', title: 'About - Interactive macOS Desktop', cat: 'Interactive', share: 0.21, engSec: 234, bounce: 14.2, conv: 0.051, topSrc: 'Direct', scroll: 93, desktop: 84 },
      { path: '/contact', title: 'Contact & Project Inquiries', cat: 'Portfolio', share: 0.11, engSec: 114, bounce: 27.6, conv: 0.148, topSrc: 'Referral', scroll: 76, desktop: 62 },
      { path: '/emotes', title: 'Twitch Emotes & Stream Pack', cat: 'Interactive', share: 0.07, engSec: 162, bounce: 21.8, conv: 0.037, topSrc: 'Social', scroll: 84, desktop: 58 },
      { path: '/brochure', title: 'Print & Brand Brochure', cat: 'Portfolio', share: 0.04, engSec: 129, bounce: 29.4, conv: 0.029, topSrc: 'Referral', scroll: 71, desktop: 67 },
      { path: '/timeline', title: 'Design & Dev Timeline', cat: 'Portfolio', share: 0.02, engSec: 108, bounce: 31.2, conv: 0.024, topSrc: 'Direct', scroll: 69, desktop: 63 }
    ];

    const countryBase = [
      { name: 'United States', code: 'US', share: 0.34 },
      { name: 'Bangladesh', code: 'BD', share: 0.24 },
      { name: 'United Kingdom', code: 'GB', share: 0.16 },
      { name: 'Germany', code: 'DE', share: 0.14 },
      { name: 'Canada', code: 'CA', share: 0.12 }
    ];

    function makeDefaultState() {
      const bars = [];
      const rnd = seed(40491);
      for (let i = 0; i < 30; i++) bars.push(1 + Math.floor(rnd() * 6));
      bars[27] = 4;
      bars[28] = 5;
      bars[29] = 6;
      return {
        view: 'snapshot',
        days: 14,
        metric: 'users',
        compare: true,
        audTab: 'devices',
        channelFilter: 'All',
        pageQuery: '',
        pageCat: 'All',
        pageSort: 'views',
        pageDir: -1,
        selectedPage: '/about',
        hoverIdx: -1,
        rtHover: -1,
        rtBars: bars,
        rtTotal: 42,
        rtPages: [
          { path: '/about', title: 'Interactive macOS Desktop', users: 16 },
          { path: '/projects', title: 'Selected Work', users: 12 },
          { path: '/', title: 'Portfolio Home', users: 9 },
          { path: '/contact', title: 'Contact & Inquiries', users: 5 }
        ],
        rtEvents: {
          page_view: 184,
          scroll: 128,
          dock_app_open: 74,
          project_open: 46,
          contact_submit: 9
        },
        rtStream: [
          { name: 'dock_app_open', path: '/about', ago: '4s ago', meta: 'analytics' },
          { name: 'page_view', path: '/projects', ago: '11s ago', meta: 'Desktop · US' },
          { name: 'scroll', path: '/about', ago: '19s ago', meta: '90% depth' },
          { name: 'project_open', path: '/projects', ago: '28s ago', meta: 'Pera Storefront' },
          { name: 'page_view', path: '/', ago: '41s ago', meta: 'Mobile · GB' }
        ]
      };
    }

    const s = (sessions.analytics ??= makeDefaultState());
    const fmtInt = (n) => Math.round(n).toLocaleString('en-US');
    const fmtShort = (n) => {
      if (n >= 10000) return (n / 1000).toFixed(1) + 'K';
      if (n >= 1000) return (n / 1000).toFixed(2).replace(/0$/, '') + 'K';
      return String(Math.round(n));
    };
    const fmtTime = (sec) => {
      const m = Math.floor(sec / 60);
      const r = Math.round(sec % 60);
      return m + 'm ' + String(r).padStart(2, '0') + 's';
    };
    const isLight = () => document.documentElement.dataset.theme === 'light';

    function sliceSeries(key) {
      const def = metricDefs[key];
      const cur = def.series.slice(-s.days);
      const prev = def.prior.slice(-s.days);
      const labels = dates28.slice(-s.days);
      const agg = (arr) =>
        def.mode === 'time' ? arr.reduce((a, b) => a + b, 0) / arr.length : arr.reduce((a, b) => a + b, 0);
      const curTotal = agg(cur);
      const prevTotal = agg(prev);
      const delta = prevTotal ? ((curTotal - prevTotal) / prevTotal) * 100 : 0;
      return { def, cur, prev, labels, curTotal, prevTotal, delta };
    }

    // Header chrome: GA4 mark + property breadcrumb + range/compare/reset controls
    title.innerHTML =
      '<span class="ga-title-wrap">' +
      gaMarkSvg +
      '<span class="ga-title-app">Analytics</span>' +
      '<span class="ga-prop-pill">shafaex.com · GA4</span>' +
      '</span>';

    const rangeWrap = el('div', 'ga-range-seg');
    rangeWrap.setAttribute('role', 'group');
    rangeWrap.setAttribute('aria-label', 'Date range');
    const rangeBtns = new Map();
    for (const d of [7, 14, 28]) {
      const rb = el('button', 'ga-range-btn', d + 'd');
      rb.type = 'button';
      rb.title = 'Last ' + d + ' days';
      rb.setAttribute('aria-label', 'Last ' + d + ' days');
      rb.onclick = () => {
        if (s.days === d) return;
        s.days = d;
        s.hoverIdx = -1;
        syncHeader();
        renderView();
      };
      rangeWrap.append(rb);
      rangeBtns.set(d, rb);
    }

    const cmpBtn = el('button', 'ctl ga-head-btn', 'Compare');
    cmpBtn.type = 'button';
    cmpBtn.title = 'Compare to preceding period';
    cmpBtn.onclick = () => {
      s.compare = !s.compare;
      syncHeader();
      renderView();
    };

    const resetBtn = el('button', 'ctl ga-head-btn', 'Reset');
    resetBtn.type = 'button';
    resetBtn.title = 'Reset analytics filters and live state';
    resetBtn.onclick = () => {
      Object.assign(s, makeDefaultState());
      syncHeader();
      renderNav();
      renderView();
    };

    controls.append(rangeWrap, cmpBtn, resetBtn);

    function syncHeader() {
      press(cmpBtn, s.compare);
      for (const [d, rb] of rangeBtns.entries()) {
        const on = s.days === d;
        rb.classList.toggle('is-on', on);
        press(rb, on);
      }
    }

    // Workspace shell: left GA4 nav rail + main scrollable report viewport
    const app = box(viewer, 'ga-app');
    const navRail = box(app, 'ga-nav');
    const navList = box(navRail, 'ga-nav-list');
    const navItems = [
      { id: 'snapshot', label: 'Reports snapshot', short: 'Snapshot', icon: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z' },
      { id: 'realtime', label: 'Realtime', short: 'Realtime', icon: 'M12 12m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M4.9 19.1a10 10 0 0 1 0-14.2M19.1 4.9a10 10 0 0 1 0 14.2M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4' },
      { id: 'acquisition', label: 'Acquisition', short: 'Acquisition', icon: 'M3 3v18h18M7 15l4-4 3 3 6-6M16 8h4v4' },
      { id: 'pages', label: 'Pages & screens', short: 'Pages', icon: 'M4 5h16M4 10h16M4 15h10M4 20h14' }
    ];
    const navBtns = new Map();
    for (const item of navItems) {
      const b = el('button', 'ga-nav-btn');
      b.type = 'button';
      b.title = item.label;
      b.setAttribute('aria-label', item.label);
      b.innerHTML = gaIco(item.icon) + '<span class="ga-nav-lbl">' + item.short + '</span>';
      if (item.id === 'realtime') b.append(el('i', 'ga-live-dot'));
      b.onclick = () => {
        if (s.view === item.id) return;
        s.view = item.id;
        s.hoverIdx = -1;
        s.rtHover = -1;
        renderNav();
        renderView();
      };
      navList.append(b);
      navBtns.set(item.id, b);
    }
    const navFoot = box(navRail, 'ga-nav-foot');
    navFoot.innerHTML =
      '<span class="ga-prop-id">G-SHAF4EX9</span><span class="ga-prop-sub">Web stream · Active</span>';

    const main = box(app, 'ga-main');

    function renderNav() {
      for (const [id, b] of navBtns.entries()) {
        const on = s.view === id;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-current', on ? 'page' : 'false');
      }
    }

    // Active canvas painters for current view so theme/fullscreen/realtime updates stay crisp & lightweight.
    let repaintPrimary = noop;
    let repaintRealtime = noop;
    let rtNumEl = null;
    let rtMetaEl = null;

    function paintLineChart(canvas, data, readoutEl) {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(240, Math.round(rect.width || 480));
      const cssH = Math.max(118, Math.round(rect.height || 152));
      const w = Math.round(cssW * dpr);
      const h = Math.round(cssH * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const c = canvas.getContext('2d');
      c.save();
      c.scale(dpr, dpr);
      c.clearRect(0, 0, cssW, cssH);

      const light = isLight();
      const padL = 40;
      const padR = 14;
      const padT = 14;
      const padB = 24;
      const plotW = cssW - padL - padR;
      const plotH = cssH - padT - padB;
      const vals = data.cur;
      const prev = data.prev;
      const allVals = s.compare ? vals.concat(prev) : vals;
      const rawMax = Math.max(...allVals, 1);
      const minV = data.def.mode === 'time' ? Math.max(0, Math.min(...allVals) - 18) : 0;
      const maxV = data.def.mode === 'time' ? rawMax + 14 : rawMax * 1.12;
      const spanV = Math.max(1, maxV - minV);
      const step = vals.length > 1 ? plotW / (vals.length - 1) : 0;
      const xOf = (i) => padL + i * step;
      const yOf = (v) => padT + plotH - ((v - minV) / spanV) * plotH;

      const gridColor = light ? 'rgba(60,64,67,0.12)' : 'rgba(232,234,237,0.10)';
      const axisColor = light ? '#5f6368' : '#9aa0a6';
      const blue = light ? '#1a73e8' : '#8ab4f8';
      const priorCol = light ? 'rgba(26,115,232,0.42)' : 'rgba(138,180,248,0.45)';

      // Horizontal gridlines & Y labels
      c.font = '500 10px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
      c.textAlign = 'right';
      c.textBaseline = 'middle';
      for (let g = 0; g <= 3; g++) {
        const ratio = g / 3;
        const y = Math.round(padT + ratio * plotH) + 0.5;
        const val = maxV - ratio * spanV;
        c.strokeStyle = gridColor;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(padL, y);
        c.lineTo(cssW - padR, y);
        c.stroke();
        c.fillStyle = axisColor;
        const lbl = data.def.mode === 'time' ? fmtTime(val) : fmtShort(val);
        c.fillText(lbl, padL - 6, y);
      }

      // X axis labels (first, middle, last)
      c.textAlign = 'center';
      c.textBaseline = 'top';
      c.fillStyle = axisColor;
      const ticks = [0, Math.floor((vals.length - 1) / 2), vals.length - 1];
      ticks.forEach((ti, k) => {
        c.textAlign = k === 0 ? 'left' : k === 2 ? 'right' : 'center';
        c.fillText(data.labels[ti], xOf(ti), padT + plotH + 7);
      });

      // Prior comparison dashed line
      if (s.compare) {
        c.save();
        c.beginPath();
        prev.forEach((v, i) => {
          const x = xOf(i);
          const y = yOf(v);
          if (i === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        });
        c.setLineDash([4, 4]);
        c.strokeStyle = priorCol;
        c.lineWidth = 1.6;
        c.stroke();
        c.restore();
      }

      // Area fill under current series
      c.beginPath();
      vals.forEach((v, i) => {
        const x = xOf(i);
        const y = yOf(v);
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      });
      c.lineTo(xOf(vals.length - 1), padT + plotH);
      c.lineTo(xOf(0), padT + plotH);
      c.closePath();
      const grad = c.createLinearGradient(0, padT, 0, padT + plotH);
      grad.addColorStop(0, light ? 'rgba(26,115,232,0.18)' : 'rgba(138,180,248,0.22)');
      grad.addColorStop(1, light ? 'rgba(26,115,232,0.01)' : 'rgba(138,180,248,0.01)');
      c.fillStyle = grad;
      c.fill();

      // Primary line
      c.beginPath();
      vals.forEach((v, i) => {
        const x = xOf(i);
        const y = yOf(v);
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      });
      c.strokeStyle = blue;
      c.lineWidth = 2.2;
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.stroke();

      // Active focus / hover indicator
      const hi = s.hoverIdx >= 0 && s.hoverIdx < vals.length ? s.hoverIdx : vals.length - 1;
      const hx = xOf(hi);
      const hy = yOf(vals[hi]);

      c.strokeStyle = light ? 'rgba(26,115,232,0.28)' : 'rgba(138,180,248,0.32)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(Math.round(hx) + 0.5, padT);
      c.lineTo(Math.round(hx) + 0.5, padT + plotH);
      c.stroke();

      if (s.compare) {
        const py = yOf(prev[hi]);
        c.beginPath();
        c.arc(hx, py, 3.2, 0, tau);
        c.fillStyle = light ? '#ffffff' : '#20232a';
        c.fill();
        c.lineWidth = 1.6;
        c.strokeStyle = priorCol;
        c.stroke();
      }

      c.beginPath();
      c.arc(hx, hy, 4.5, 0, tau);
      c.fillStyle = blue;
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = light ? '#ffffff' : '#20232a';
      c.stroke();
      c.restore();

      if (readoutEl) {
        const vStr = data.def.mode === 'time' ? fmtTime(vals[hi]) : fmtInt(vals[hi]);
        const pDiff = prev[hi] ? ((vals[hi] - prev[hi]) / prev[hi]) * 100 : 0;
        const sign = pDiff >= 0 ? '+' : '';
        readoutEl.innerHTML =
          '<span class="ga-rd-date">' +
          data.labels[hi] +
          '</span><strong>' +
          vStr +
          '</strong><span class="ga-rd-unit">' +
          data.def.unit +
          '</span>' +
          (s.compare
            ? '<span class="ga-rd-cmp ' +
              (pDiff >= 0 ? 'is-up' : 'is-dn') +
              '">' +
              sign +
              pDiff.toFixed(1) +
              '% vs prior</span>'
            : '');
      }
    }

    function paintRtBars(canvas, metaEl) {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(150, Math.round(rect.width || 220));
      const cssH = Math.max(54, Math.round(rect.height || 66));
      const w = Math.round(cssW * dpr);
      const h = Math.round(cssH * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const c = canvas.getContext('2d');
      c.save();
      c.scale(dpr, dpr);
      c.clearRect(0, 0, cssW, cssH);

      const light = isLight();
      const bars = s.rtBars;
      const maxV = Math.max(...bars, 6);
      const gap = 2.5;
      const barW = Math.max(2, (cssW - gap * (bars.length - 1)) / bars.length);
      const baseCol = light ? '#1a73e8' : '#8ab4f8';
      const dimCol = light ? 'rgba(26,115,232,0.52)' : 'rgba(138,180,248,0.48)';
      const hiCol = light ? '#174ea6' : '#aecbfa';

      c.strokeStyle = light ? 'rgba(60,64,67,0.12)' : 'rgba(232,234,237,0.12)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(0, cssH - 0.5);
      c.lineTo(cssW, cssH - 0.5);
      c.stroke();

      bars.forEach((v, i) => {
        const bh = Math.max(3, (v / maxV) * (cssH - 8));
        const x = i * (barW + gap);
        const y = cssH - bh - 1;
        const isHi = s.rtHover === i || (s.rtHover < 0 && i === bars.length - 1);
        c.fillStyle = isHi ? hiCol : i > bars.length - 6 ? baseCol : dimCol;
        c.beginPath();
        c.roundRect(x, y, barW, bh, [2, 2, 0, 0]);
        c.fill();
      });
      c.restore();

      if (metaEl) {
        if (s.rtHover >= 0 && s.rtHover < bars.length) {
          const minsAgo = bars.length - 1 - s.rtHover;
          metaEl.textContent =
            (minsAgo === 0 ? 'Just now' : minsAgo + 'm ago') + ' · ' + bars[s.rtHover] + ' active users';
        } else {
          metaEl.textContent = 'Users per minute · Last 30 min';
        }
      }
    }

    function wireRtCanvas(canvas, metaEl) {
      canvas.onpointermove = (e) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width) return;
        const idx = clamp(Math.floor(((e.clientX - rect.left) / rect.width) * s.rtBars.length), 0, s.rtBars.length - 1);
        if (idx !== s.rtHover) {
          s.rtHover = idx;
          paintRtBars(canvas, metaEl);
        }
      };
      canvas.onpointerleave = () => {
        if (s.rtHover !== -1) {
          s.rtHover = -1;
          paintRtBars(canvas, metaEl);
        }
      };
    }

    function renderSnapshot() {
      const topGrid = box(main, 'ga-snap-top');

      // Primary GA4 Metric Tabs + Trend Chart Card
      const hero = box(topGrid, 'ga-card ga-hero');
      const kpiBar = box(hero, 'ga-kpis');
      for (const key of Object.keys(metricDefs)) {
        const data = sliceSeries(key);
        const btn = el('button', 'ga-kpi' + (s.metric === key ? ' is-on' : ''));
        btn.type = 'button';
        const valText = data.def.mode === 'time' ? fmtTime(data.curTotal) : fmtShort(data.curTotal);
        const sign = data.delta >= 0 ? '+' : '';
        btn.innerHTML =
          '<span class="ga-kpi-lbl">' +
          data.def.label +
          '</span><strong class="ga-kpi-val">' +
          valText +
          '</strong>' +
          (s.compare
            ? '<span class="ga-kpi-delta ' + (data.delta >= 0 ? 'is-up' : 'is-dn') + '">' + sign + data.delta.toFixed(1) + '%</span>'
            : '<span class="ga-kpi-delta is-flat">Last ' + s.days + 'd</span>');
        btn.onclick = () => {
          if (s.metric === key) return;
          s.metric = key;
          s.hoverIdx = -1;
          renderView();
        };
        kpiBar.append(btn);
      }

      const activeData = sliceSeries(s.metric);
      const readBar = box(hero, 'ga-readout');
      const chartWrap = box(hero, 'ga-chart-wrap');
      const cv = el('canvas', 'ga-chart-cv');
      chartWrap.append(cv);

      const paintHero = () => paintLineChart(cv, activeData, readBar);
      repaintPrimary = paintHero;
      cv.onpointermove = (e) => {
        const rect = cv.getBoundingClientRect();
        const padL = 40;
        const padR = 14;
        const plotW = Math.max(1, rect.width - padL - padR);
        const rel = clamp((e.clientX - rect.left - padL) / plotW, 0, 1);
        const idx = Math.round(rel * (activeData.cur.length - 1));
        if (idx !== s.hoverIdx) {
          s.hoverIdx = idx;
          paintHero();
        }
      };
      cv.onpointerleave = () => {
        if (s.hoverIdx !== -1) {
          s.hoverIdx = -1;
          paintHero();
        }
      };

      // Right Realtime Mini Card
      const rtCard = box(topGrid, 'ga-card ga-rt-card');
      const rtHead = box(rtCard, 'ga-card-head');
      rtHead.innerHTML =
        '<span class="ga-rt-title"><i class="ga-live-dot"></i>Users in last 30 minutes</span>';
      const rtNum = el('div', 'ga-rt-num', String(s.rtTotal));
      rtNumEl = rtNum;
      const rtSub = el('div', 'ga-rt-sub', 'Users per minute · Last 30 min');
      rtMetaEl = rtSub;
      const rtWrap = box(rtCard, 'ga-rt-cv-wrap');
      const rtCv = el('canvas', 'ga-rt-cv');
      rtWrap.append(rtCv);
      wireRtCanvas(rtCv, rtSub);
      repaintRealtime = () => paintRtBars(rtCv, rtSub);

      const rtList = box(rtCard, 'ga-rt-list');
      const rtListHead = box(rtList, 'ga-rt-lh');
      rtListHead.append(el('span', '', 'Top active pages'), el('span', '', 'Users'));
      s.rtPages.slice(0, 3).forEach((p) => {
        const row = box(rtList, 'ga-rt-row');
        row.append(el('span', 'ga-mono', p.path), el('strong', '', String(p.users)));
      });
      const rtMore = el('button', 'ga-link-btn', 'View realtime →');
      rtMore.type = 'button';
      rtMore.onclick = () => {
        s.view = 'realtime';
        renderNav();
        renderView();
      };
      rtCard.append(rtHead, rtNum, rtSub, rtWrap, rtList, rtMore);

      // Bottom Row: Channels + Devices/Countries
      const botGrid = box(main, 'ga-snap-bot');
      const totalUsers = sliceSeries('users').curTotal;

      const chCard = box(botGrid, 'ga-card ga-mini-card');
      const chHead = box(chCard, 'ga-card-head');
      chHead.append(el('b', '', 'Traffic acquisition'), el('span', 'ga-card-sub', 'Sessions by channel'));
      const chList = box(chCard, 'ga-bars');
      const light = isLight();
      channelData.forEach((ch) => {
        const sessionsN = Math.round(totalUsers * 1.24 * ch.share);
        const btn = el('button', 'ga-bar-row');
        btn.type = 'button';
        btn.innerHTML =
          '<div class="ga-bar-top"><span>' +
          ch.id +
          '</span><strong>' +
          fmtInt(sessionsN) +
          ' <small>' +
          Math.round(ch.share * 100) +
          '%</small></strong></div>' +
          '<div class="ga-bar-track"><i style="width:' +
          Math.round(ch.share * 100) +
          '%;background:' +
          (light ? ch.color : ch.darkColor) +
          '"></i></div>';
        btn.onclick = () => {
          s.channelFilter = ch.id;
          s.view = 'acquisition';
          renderNav();
          renderView();
        };
        chList.append(btn);
      });

      const audCard = box(botGrid, 'ga-card ga-mini-card');
      const audHead = box(audCard, 'ga-card-head');
      audHead.append(el('b', '', s.audTab === 'devices' ? 'Users by device' : 'Top countries'));
      const audSw = box(audHead, 'ga-seg');
      for (const [id, lbl] of [
        ['devices', 'Devices'],
        ['countries', 'Countries']
      ]) {
        const sb = el('button', 'ga-seg-btn' + (s.audTab === id ? ' is-on' : ''), lbl);
        sb.type = 'button';
        sb.onclick = () => {
          if (s.audTab === id) return;
          s.audTab = id;
          renderView();
        };
        audSw.append(sb);
      }

      if (s.audTab === 'devices') {
        const devShares = s.days === 7 ? [64, 31, 5] : s.days === 28 ? [59, 36, 5] : [61, 34, 5];
        const devCols = light ? ['#1a73e8', '#12b5cb', '#9334e6'] : ['#8ab4f8', '#78d9ec', '#c58af9'];
        const devNames = ['Desktop', 'Mobile', 'Tablet'];
        const stack = box(audCard, 'ga-stack');
        devShares.forEach((pct, i) => {
          const seg = el('i');
          seg.style.width = pct + '%';
          seg.style.background = devCols[i];
          stack.append(seg);
        });
        const list = box(audCard, 'ga-bars');
        devNames.forEach((name, i) => {
          const row = box(list, 'ga-dev-row');
          const count = Math.round((totalUsers * devShares[i]) / 100);
          row.innerHTML =
            '<span class="ga-dev-name"><i style="background:' +
            devCols[i] +
            '"></i>' +
            name +
            '</span><strong>' +
            fmtInt(count) +
            ' <small>' +
            devShares[i] +
            '%</small></strong>';
        });
      } else {
        const list = box(audCard, 'ga-bars');
        countryBase.forEach((co) => {
          const count = Math.round(totalUsers * co.share);
          const pct = Math.round(co.share * 100);
          const row = box(list, 'ga-bar-row is-static');
          row.innerHTML =
            '<div class="ga-bar-top"><span><b class="ga-cc">' +
            co.code +
            '</b>' +
            co.name +
            '</span><strong>' +
            fmtInt(count) +
            ' <small>' +
            pct +
            '%</small></strong></div>' +
            '<div class="ga-bar-track"><i style="width:' +
            pct +
            '%"></i></div>';
        });
      }

      requestAnimationFrame(() => {
        paintHero();
        paintRtBars(rtCv, rtSub);
      });
    }

    function triggerLiveEvent(evName, path, meta) {
      s.rtTotal = clamp(s.rtTotal + 1, 18, 128);
      s.rtBars[s.rtBars.length - 1] = clamp(s.rtBars[s.rtBars.length - 1] + 1, 1, 18);
      s.rtEvents[evName] = (s.rtEvents[evName] || 0) + 1;
      const pRow = s.rtPages.find((p) => p.path === path);
      if (pRow) pRow.users += 1;
      s.rtStream.unshift({ name: evName, path, ago: 'just now', meta });
      if (s.rtStream.length > 6) s.rtStream.pop();
      renderView();
    }

    function renderRealtime() {
      const topBar = box(main, 'ga-card ga-rt-banner');
      const leftInfo = box(topBar, 'ga-rt-binfo');
      leftInfo.innerHTML =
        '<span class="ga-rt-title"><i class="ga-live-dot"></i>Realtime overview</span>' +
        '<span class="ga-card-sub">Live stream · shafaex.com</span>';
      const simWrap = box(topBar, 'ga-sim-row');
      simWrap.append(el('span', 'ga-sim-lbl', 'Send test event:'));
      for (const [evName, path, meta] of [
        ['page_view', '/about', 'Desktop · Live'],
        ['project_open', '/projects', 'Case study'],
        ['dock_app_open', '/about', 'GA4 preview'],
        ['contact_submit', '/contact', 'Inquiry sent']
      ]) {
        const b = el('button', 'ga-chip', '+ ' + evName);
        b.type = 'button';
        b.onclick = () => triggerLiveEvent(evName, path, meta);
        simWrap.append(b);
      }

      const grid = box(main, 'ga-rt-grid');
      const leftCol = box(grid, 'ga-col-stack');

      const pulseCard = box(leftCol, 'ga-card ga-rt-big');
      const pHead = box(pulseCard, 'ga-card-head');
      pHead.append(el('b', '', 'Active users in last 30 minutes'), el('span', 'ga-card-sub', 'Updated live'));
      const rtNum = el('div', 'ga-rt-num is-lg', String(s.rtTotal));
      rtNumEl = rtNum;
      const rtSub = el('div', 'ga-rt-sub', 'Users per minute · Last 30 min');
      rtMetaEl = rtSub;
      const rtWrap = box(pulseCard, 'ga-rt-cv-wrap is-lg');
      const rtCv = el('canvas', 'ga-rt-cv');
      rtWrap.append(rtCv);
      wireRtCanvas(rtCv, rtSub);
      repaintRealtime = () => paintRtBars(rtCv, rtSub);
      pulseCard.append(rtNum, rtSub, rtWrap);

      const pgCard = box(leftCol, 'ga-card ga-mini-card');
      const pgHead = box(pgCard, 'ga-card-head');
      pgHead.append(el('b', '', 'Active pages'), el('span', 'ga-card-sub', 'Current viewers'));
      const pgList = box(pgCard, 'ga-bars');
      const maxP = Math.max(...s.rtPages.map((p) => p.users), 1);
      s.rtPages.forEach((p) => {
        const pct = Math.round((p.users / maxP) * 100);
        const row = box(pgList, 'ga-bar-row is-static');
        row.innerHTML =
          '<div class="ga-bar-top"><span class="ga-mono">' +
          p.path +
          ' <small class="ga-dim">' +
          p.title +
          '</small></span><strong>' +
          p.users +
          '</strong></div><div class="ga-bar-track"><i style="width:' +
          pct +
          '%"></i></div>';
      });

      const rightCol = box(grid, 'ga-col-stack');
      const evCard = box(rightCol, 'ga-card ga-mini-card');
      const evHead = box(evCard, 'ga-card-head');
      evHead.append(el('b', '', 'Event count by name'), el('span', 'ga-card-sub', 'Last 30 min'));
      const evEntries = Object.entries(s.rtEvents).sort((a, b) => b[1] - a[1]);
      const maxEv = Math.max(...evEntries.map((e) => e[1]), 1);
      const evList = box(evCard, 'ga-bars');
      evEntries.forEach(([name, count]) => {
        const pct = Math.round((count / maxEv) * 100);
        const row = box(evList, 'ga-bar-row is-static');
        row.innerHTML =
          '<div class="ga-bar-top"><span class="ga-mono">' +
          name +
          '</span><strong>' +
          fmtInt(count) +
          '</strong></div><div class="ga-bar-track"><i style="width:' +
          pct +
          '%"></i></div>';
      });

      const streamCard = box(rightCol, 'ga-card ga-mini-card');
      const stHead = box(streamCard, 'ga-card-head');
      stHead.append(el('b', '', 'Live event stream'), el('span', 'ga-card-sub', 'Latest 5 hits'));
      const stList = box(streamCard, 'ga-stream');
      s.rtStream.slice(0, 5).forEach((hit) => {
        const row = box(stList, 'ga-stream-row');
        row.innerHTML =
          '<span class="ga-ev-tag">' +
          hit.name +
          '</span><span class="ga-mono">' +
          hit.path +
          '</span><span class="ga-stream-meta">' +
          hit.meta +
          '</span><span class="ga-stream-ago">' +
          hit.ago +
          '</span>';
      });

      requestAnimationFrame(() => paintRtBars(rtCv, rtSub));
    }

    function renderAcquisition() {
      const totalUsers = sliceSeries('users').curTotal;
      const rows = channelData.map((ch) => {
        const users = Math.round(totalUsers * ch.share);
        const sessionsN = Math.round(users * 1.24);
        const engaged = Math.round((sessionsN * ch.engRate) / 100);
        const keyEvents = Math.max(1, Math.round(sessionsN * ch.convRate));
        return { ...ch, users, sessions: sessionsN, engaged, keyEvents };
      });
      const shown = s.channelFilter === 'All' ? rows : rows.filter((r) => r.id === s.channelFilter);
      const sumSessions = shown.reduce((a, r) => a + r.sessions, 0);
      const sumEngaged = shown.reduce((a, r) => a + r.engaged, 0);
      const avgEngRate = sumSessions ? (sumEngaged / sumSessions) * 100 : 0;
      const sumConv = shown.reduce((a, r) => a + r.keyEvents, 0);

      const strip = box(main, 'ga-stat-strip');
      for (const [lbl, val, sub] of [
        ['Sessions', fmtInt(sumSessions), s.channelFilter === 'All' ? 'All channels' : s.channelFilter],
        ['Engaged sessions', fmtInt(sumEngaged), 'Last ' + s.days + ' days'],
        ['Engagement rate', avgEngRate.toFixed(1) + '%', 'Active interaction'],
        ['Key events', fmtInt(sumConv), 'Inquiries & views']
      ]) {
        const c = box(strip, 'ga-card ga-stat');
        c.innerHTML = '<span>' + lbl + '</span><strong>' + val + '</strong><small>' + sub + '</small>';
      }

      const mixCard = box(main, 'ga-card ga-table-card');
      const mixHead = box(mixCard, 'ga-card-head');
      mixHead.append(el('b', '', 'Session primary channel group'));
      const chips = box(mixHead, 'ga-chip-row');
      for (const name of ['All', ...channelData.map((c) => c.id)]) {
        const b = el('button', 'ga-chip' + (s.channelFilter === name ? ' is-on' : ''), name);
        b.type = 'button';
        b.onclick = () => {
          s.channelFilter = name;
          renderView();
        };
        chips.append(b);
      }

      const light = isLight();
      const stack = box(mixCard, 'ga-stack is-tall');
      rows.forEach((r) => {
        const seg = el('i');
        seg.style.width = (r.share * 100).toFixed(1) + '%';
        seg.style.background = light ? r.color : r.darkColor;
        seg.style.opacity = s.channelFilter === 'All' || s.channelFilter === r.id ? '1' : '0.24';
        seg.title = r.id + ' (' + Math.round(r.share * 100) + '%)';
        stack.append(seg);
      });

      const tblWrap = box(mixCard, 'ga-tbl-wrap');
      const table = el('table', 'ga-table');
      table.innerHTML =
        '<thead><tr><th>Channel group</th><th class="num">Users</th><th class="num">Sessions</th><th class="num">Engaged</th><th class="num">Eng. rate</th><th class="num">Avg. time</th><th class="num">Key events</th></tr></thead>';
      const tbody = el('tbody');
      rows.forEach((r) => {
        const tr = el('tr', s.channelFilter === r.id ? 'is-sel' : '');
        tr.innerHTML =
          '<td><span class="ga-ch-cell"><i style="background:' +
          (light ? r.color : r.darkColor) +
          '"></i>' +
          r.id +
          '</span></td><td class="num">' +
          fmtInt(r.users) +
          '</td><td class="num">' +
          fmtInt(r.sessions) +
          '</td><td class="num">' +
          fmtInt(r.engaged) +
          '</td><td class="num">' +
          r.engRate.toFixed(1) +
          '%</td><td class="num">' +
          fmtTime(r.avgSec) +
          '</td><td class="num"><strong>' +
          fmtInt(r.keyEvents) +
          '</strong></td>';
        tr.onclick = () => {
          s.channelFilter = s.channelFilter === r.id ? 'All' : r.id;
          renderView();
        };
        tbody.append(tr);
      });
      table.append(tbody);
      tblWrap.append(table);
    }

    function renderPages() {
      const totalViews = Math.round(sliceSeries('events').curTotal * 0.54);
      const totalUsers = sliceSeries('users').curTotal;

      const card = box(main, 'ga-card ga-table-card');
      const head = box(card, 'ga-card-head ga-pg-head');
      const search = el('input', 'ga-search');
      search.type = 'search';
      search.placeholder = 'Filter page path or title…';
      search.setAttribute('aria-label', 'Filter pages');
      search.value = s.pageQuery;
      search.oninput = () => {
        s.pageQuery = search.value;
        renderPagesTable();
      };
      const catRow = box(head, 'ga-chip-row');
      for (const cat of ['All', 'Portfolio', 'Interactive']) {
        const b = el('button', 'ga-chip' + (s.pageCat === cat ? ' is-on' : ''), cat);
        b.type = 'button';
        b.onclick = () => {
          s.pageCat = cat;
          renderView();
        };
        catRow.append(b);
      }
      head.prepend(search);

      const tblWrap = box(card, 'ga-tbl-wrap');
      const detailBar = box(card, 'ga-pg-detail');

      function renderPagesTable() {
        const qStr = s.pageQuery.trim().toLowerCase();
        const computed = pageBase
          .filter((p) => (s.pageCat === 'All' || p.cat === s.pageCat))
          .filter((p) => !qStr || p.path.toLowerCase().includes(qStr) || p.title.toLowerCase().includes(qStr))
          .map((p) => {
            const views = Math.round(totalViews * p.share);
            const users = Math.round(totalUsers * p.share * 1.12);
            const keyEvents = Math.max(1, Math.round(users * p.conv));
            return { ...p, views, users, keyEvents };
          });

        computed.sort((a, b) => {
          const av = a[s.pageSort];
          const bv = b[s.pageSort];
          if (typeof av === 'string') return av.localeCompare(bv) * s.pageDir;
          return (av - bv) * s.pageDir;
        });

        const maxViews = Math.max(...computed.map((p) => p.views), 1);
        tblWrap.replaceChildren();
        const table = el('table', 'ga-table');
        const thead = el('thead');
        const htr = el('tr');
        const cols = [
          ['path', 'Page path & title', false],
          ['views', 'Views', true],
          ['users', 'Users', true],
          ['engSec', 'Avg. time', true],
          ['bounce', 'Bounce', true],
          ['keyEvents', 'Key events', true]
        ];
        cols.forEach(([key, lbl, num]) => {
          const th = el('th', num ? 'num' : '');
          const sb = el('button', 'ga-th-btn' + (s.pageSort === key ? ' is-sort' : ''));
          sb.type = 'button';
          sb.textContent = lbl + (s.pageSort === key ? (s.pageDir < 0 ? ' ↓' : ' ↑') : '');
          sb.onclick = () => {
            if (s.pageSort === key) s.pageDir *= -1;
            else {
              s.pageSort = key;
              s.pageDir = key === 'path' ? 1 : -1;
            }
            renderPagesTable();
          };
          th.append(sb);
          htr.append(th);
        });
        thead.append(htr);
        table.append(thead);

        const tbody = el('tbody');
        if (!computed.length) {
          const tr = el('tr');
          tr.innerHTML = '<td colspan="6" class="ga-empty">No pages match "' + qStr.replace(/</g, '&lt;') + '"</td>';
          tbody.append(tr);
        } else {
          computed.forEach((p) => {
            const tr = el('tr', s.selectedPage === p.path ? 'is-sel' : '');
            const pct = Math.round((p.views / maxViews) * 100);
            tr.innerHTML =
              '<td><div class="ga-pg-cell"><span class="ga-mono">' +
              p.path +
              '</span><small>' +
              p.title +
              '</small></div></td>' +
              '<td class="num"><div class="ga-view-cell"><span>' +
              fmtInt(p.views) +
              '</span><i style="width:' +
              pct +
              '%"></i></div></td>' +
              '<td class="num">' +
              fmtInt(p.users) +
              '</td>' +
              '<td class="num">' +
              fmtTime(p.engSec) +
              '</td>' +
              '<td class="num">' +
              p.bounce.toFixed(1) +
              '%</td>' +
              '<td class="num"><strong>' +
              fmtInt(p.keyEvents) +
              '</strong></td>';
            tr.onclick = () => {
              s.selectedPage = p.path;
              renderPagesTable();
            };
            tbody.append(tr);
          });
        }
        table.append(tbody);
        tblWrap.append(table);

        const picked = computed.find((p) => p.path === s.selectedPage) || computed[0];
        if (picked) {
          detailBar.innerHTML =
            '<span class="ga-mono">' +
            picked.path +
            '</span>' +
            '<span>Top channel: <b>' +
            picked.topSrc +
            '</b></span>' +
            '<span>Avg. scroll depth: <b>' +
            picked.scroll +
            '%</b></span>' +
            '<span>Desktop split: <b>' +
            picked.desktop +
            '%</b></span>';
        } else {
          detailBar.textContent = 'Select a page row to inspect channel and scroll metrics.';
        }
      }

      renderPagesTable();
    }

    function renderView() {
      repaintPrimary = noop;
      repaintRealtime = noop;
      rtNumEl = null;
      rtMetaEl = null;
      main.replaceChildren();
      main.scrollTop = 0;
      if (s.view === 'snapshot') renderSnapshot();
      else if (s.view === 'realtime') renderRealtime();
      else if (s.view === 'acquisition') renderAcquisition();
      else renderPages();
    }

    // Gentle live Realtime heartbeat (zero DOM rebuilds; updates count + repaints tiny 30-bar canvas).
    let tickStep = 0;
    const liveTimer = setInterval(() => {
      if (panel.hidden) return;
      tickStep += 1;
      const drift = tickStep % 3 === 0 ? 1 : tickStep % 3 === 1 ? -1 : 0;
      s.rtTotal = clamp(s.rtTotal + drift, 26, 98);
      if (tickStep % 4 === 0) {
        s.rtBars.shift();
        s.rtBars.push(clamp(3 + ((tickStep * 3) % 5), 1, 14));
      } else {
        const last = s.rtBars.length - 1;
        s.rtBars[last] = clamp(s.rtBars[last] + drift, 1, 16);
      }
      if (rtNumEl) rtNumEl.textContent = String(s.rtTotal);
      repaintRealtime();
    }, 2600);

    // Repaint canvases immediately on Light/Dark theme switch.
    const themeObs = new MutationObserver(() => {
      repaintPrimary();
      repaintRealtime();
    });
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    // Gate ResizeObserver to actual fullscreen toggles to avoid per-frame animation overhead.
    let lastBig = panel.classList.contains('big');
    const resizeObs = new ResizeObserver(() => {
      const nowBig = panel.classList.contains('big');
      if (nowBig !== lastBig) {
        lastBig = nowBig;
        requestAnimationFrame(() => {
          repaintPrimary();
          repaintRealtime();
        });
      }
    });
    resizeObs.observe(panel);

    setEsc(() => {
      if (s.view === 'pages' && s.pageQuery) {
        s.pageQuery = '';
        renderView();
        return true;
      }
      if (s.view === 'acquisition' && s.channelFilter !== 'All') {
        s.channelFilter = 'All';
        renderView();
        return true;
      }
      return false;
    });

    setCleanup(() => {
      clearInterval(liveTimer);
      themeObs.disconnect();
      resizeObs.disconnect();
    });

    syncHeader();
    renderNav();
    renderView();
  }
  function ads(winCtx) {
    const { panel, viewer, controls, title, setCleanup, setEsc } = winCtx;
    const gadsIco = (d) =>
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
      d +
      '"/></svg>';
    const gadsMarkSvg =
      '<svg class="gads-mark" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M4.2 19.6 11.4 5.2a2.1 2.1 0 0 1 3.7 1.9L7.9 21.5a2.1 2.1 0 0 1-3.7-1.9Z" fill="#FBBC04"/>' +
      '<path d="M12.6 5.2a2.1 2.1 0 0 1 3.7 0l5.4 10.8a2.1 2.1 0 0 1-3.7 1.9L12.6 7.1a2.1 2.1 0 0 1 0-1.9Z" fill="#4285F4"/>' +
      '<circle cx="6.2" cy="18.8" r="2.6" fill="#34A853"/>' +
      '</svg>';

    const dates30 = [
      'Dec 16', 'Dec 17', 'Dec 18', 'Dec 19', 'Dec 20', 'Dec 21', 'Dec 22', 'Dec 23', 'Dec 24', 'Dec 25',
      'Dec 26', 'Dec 27', 'Dec 28', 'Dec 29', 'Dec 30', 'Dec 31', 'Jan 1', 'Jan 2', 'Jan 3', 'Jan 4',
      'Jan 5', 'Jan 6', 'Jan 7', 'Jan 8', 'Jan 9', 'Jan 10', 'Jan 11', 'Jan 12', 'Jan 13', 'Jan 14'
    ];
    // Normalized daily demand curve (30 days) scaled live by enabled campaigns & daily budgets.
    const dayCurve = [
      0.74, 0.78, 0.82, 0.79, 0.85, 0.71, 0.68, 0.81, 0.86, 0.72,
      0.83, 0.89, 0.94, 0.91, 0.96, 0.92, 0.84, 0.98, 1.04, 0.97,
      1.06, 1.12, 1.09, 1.02, 0.99, 1.14, 1.21, 1.16, 1.24, 1.29
    ];

    const adPresets = {
      studio: {
        label: 'Portfolio Studio',
        h1: 'Creative Design & Code',
        h2: 'Shafayat Uddin Studio',
        h3: 'Interactive Web & Brand',
        d1: 'Design systems, motion-rich websites, and brand craft built for speed and clarity.',
        d2: 'Explore live case studies and book a product or web sprint directly online.',
        path1: 'studio',
        path2: 'work',
        domain: 'shafaex.com',
        sitelinks: ['Selected Work', 'Interactive About', 'Contact Studio', 'Brand Systems']
      },
      roastery: {
        label: 'Coffee Roastery',
        h1: 'Small-Batch Single Origin',
        h2: 'Roast & Bloom Coffee',
        h3: 'Roasted Fresh Every Monday',
        d1: 'Direct-trade espresso and filter beans shipped within 24 hours of roasting.',
        d2: 'Subscribe for 15% off weekly bags with free doorstep delivery nationwide.',
        path1: 'coffee',
        path2: 'roasts',
        domain: 'roastbloom.example',
        sitelinks: ['Tasting Packs', 'Espresso Blends', 'Subscriptions', 'Brew Guides']
      },
      workshop: {
        label: 'Bike Workshop',
        h1: 'Same-Day Bike Repairs',
        h2: 'Spoke Neighborhood Shop',
        h3: 'Book a Tune-Up Online',
        d1: 'Certified mechanics for commuter, road, and gravel bikes. Walk-ins welcome daily.',
        d2: 'Transparent flat-rate service packages with complimentary safety inspections.',
        path1: 'repairs',
        path2: 'tune-up',
        domain: 'spoke.example',
        sitelinks: ['Tune-Up Rates', 'Book Service', 'Wheel Building', 'Shop Hours']
      }
    };

    function makeDefaultState() {
      return {
        view: 'overview',
        days: 14,
        primaryMetric: 'clicks',
        secondaryMetric: 'cost',
        hoverIdx: -1,
        campaigns: [
          { id: 'c1', name: 'Search - Brand & Studio', type: 'Search', enabled: true, budget: 48, cpc: 0.42, ctr: 8.6, cvr: 0.068, roas: 5.4 },
          { id: 'c2', name: 'PMax - Storefront Launch', type: 'PMax', enabled: true, budget: 62, cpc: 0.56, ctr: 5.2, cvr: 0.054, roas: 4.8 },
          { id: 'c3', name: 'YouTube - Motion Reel', type: 'Video', enabled: true, budget: 30, cpc: 0.24, ctr: 3.1, cvr: 0.026, roas: 3.4 },
          { id: 'c4', name: 'Search - Design Systems', type: 'Search', enabled: true, budget: 36, cpc: 0.64, ctr: 6.4, cvr: 0.059, roas: 4.6 },
          { id: 'c5', name: 'Display - Warm Retargeting', type: 'Display', enabled: false, budget: 22, cpc: 0.19, ctr: 1.8, cvr: 0.029, roas: 3.9 }
        ],
        ad: { ...adPresets.studio, preset: 'studio', device: 'desktop', showSitelinks: true },
        kwQuery: '',
        kwMatchFilter: 'All',
        keywords: [
          { id: 'k1', text: 'creative web designer', match: 'Exact', enabled: true, qs: 9, clicks: 412, ctr: 9.4, cpc: 0.44, conv: 31 },
          { id: 'k2', text: 'interactive portfolio developer', match: 'Phrase', enabled: true, qs: 9, clicks: 328, ctr: 8.1, cpc: 0.39, conv: 24 },
          { id: 'k3', text: 'design system consultant', match: 'Phrase', enabled: true, qs: 8, clicks: 246, ctr: 6.8, cpc: 0.62, conv: 17 },
          { id: 'k4', text: 'motion ui agency', match: 'Broad', enabled: true, qs: 7, clicks: 194, ctr: 4.9, cpc: 0.58, conv: 11 },
          { id: 'k5', text: 'brand identity studio', match: 'Exact', enabled: true, qs: 8, clicks: 178, ctr: 7.5, cpc: 0.51, conv: 14 },
          { id: 'k6', text: 'free portfolio templates', match: 'Broad', enabled: false, qs: 4, clicks: 48, ctr: 1.9, cpc: 0.31, conv: 1 }
        ]
      };
    }

    const s =
      sessions.ads && !Array.isArray(sessions.ads) && sessions.ads.campaigns
        ? sessions.ads
        : (sessions.ads = makeDefaultState());

    const fmtInt = (n) => Math.round(n).toLocaleString('en-US');
    const fmtShort = (n) => {
      if (n >= 100000) return (n / 1000).toFixed(0) + 'K';
      if (n >= 10000) return (n / 1000).toFixed(1) + 'K';
      if (n >= 1000) return (n / 1000).toFixed(2).replace(/0$/, '') + 'K';
      return String(Math.round(n));
    };
    const fmtMoney = (n) => '$' + Math.round(n).toLocaleString('en-US');
    const fmtMoney2 = (n) => '$' + n.toFixed(2);
    const isLight = () => document.documentElement.dataset.theme === 'light';

    const metricMeta = {
      clicks: { label: 'Clicks', color: '#1a73e8', dark: '#8ab4f8', fmt: fmtShort, full: fmtInt },
      impr: { label: 'Impressions', color: '#d93025', dark: '#f28b82', fmt: fmtShort, full: fmtInt },
      conv: { label: 'Conversions', color: '#e37400', dark: '#fdd663', fmt: fmtInt, full: fmtInt },
      cost: { label: 'Cost', color: '#188038', dark: '#81c995', fmt: fmtMoney, full: fmtMoney }
    };

    function computeAccount() {
      const curve = dayCurve.slice(-s.days);
      const labels = dates30.slice(-s.days);
      const scaleDays = curve.reduce((a, b) => a + b, 0);
      const activeCamps = s.campaigns.filter((c) => c.enabled);

      const campStats = s.campaigns.map((c) => {
        const spend = c.enabled ? c.budget * scaleDays * 0.94 : 0;
        const clicks = c.enabled ? spend / c.cpc : 0;
        const impr = c.enabled ? clicks / (c.ctr / 100) : 0;
        const conv = c.enabled ? clicks * c.cvr : 0;
        const rev = spend * c.roas;
        return { ...c, spend, clicks, impr, conv, rev };
      });

      const totals = {
        clicks: campStats.reduce((a, c) => a + c.clicks, 0),
        impr: campStats.reduce((a, c) => a + c.impr, 0),
        conv: campStats.reduce((a, c) => a + c.conv, 0),
        cost: campStats.reduce((a, c) => a + c.spend, 0),
        rev: campStats.reduce((a, c) => a + c.rev, 0),
        dailyBudget: activeCamps.reduce((a, c) => a + c.budget, 0)
      };

      const series = { clicks: [], impr: [], conv: [], cost: [] };
      const shapes = {
        clicks: curve.map((f, i) => f * (1 + 0.04 * sin(i * 0.72))),
        impr: curve.map((f, i) => f * (1 + 0.09 * cos(i * 0.55 + 0.6))),
        conv: curve.map((f, i) => f * (1 + 0.14 * sin(i * 0.95 - 0.8))),
        cost: curve.map((f, i) => f * (1 + 0.06 * cos(i * 0.68 - 0.4)))
      };
      for (const k of ['clicks', 'impr', 'conv', 'cost']) {
        const sumS = shapes[k].reduce((a, b) => a + b, 0) || 1;
        series[k] = shapes[k].map((v) => {
          const val = (totals[k] * v) / sumS;
          return k === 'conv' ? Math.max(0, Math.round(val * 10) / 10) : Math.round(val);
        });
      }

      const cpc = totals.clicks ? totals.cost / totals.clicks : 0;
      const ctr = totals.impr ? (totals.clicks / totals.impr) * 100 : 0;
      const roas = totals.cost ? totals.rev / totals.cost : 0;
      return { campStats, totals, series, labels, activeCount: activeCamps.length, cpc, ctr, roas };
    }

    function computeAdStrength(ad) {
      let score = 15;
      const hs = [ad.h1, ad.h2, ad.h3].map((x) => x.trim()).filter(Boolean);
      const ds = [ad.d1, ad.d2].map((x) => x.trim()).filter(Boolean);
      score += Math.min(3, hs.length) * 14;
      if (hs.some((h) => h.length >= 16)) score += 10;
      if (hs.length >= 2 && hs[0].toLowerCase() !== hs[1].toLowerCase()) score += 8;
      score += Math.min(2, ds.length) * 10;
      if (ds.some((d) => d.length >= 48)) score += 8;
      if (ad.showSitelinks) score += 7;
      score = clamp(score, 12, 100);
      const label = score >= 85 ? 'Excellent' : score >= 68 ? 'Good' : score >= 45 ? 'Average' : 'Poor';
      return { score, label };
    }

    // Header chrome
    title.innerHTML =
      '<span class="gads-title-wrap">' +
      gadsMarkSvg +
      '<span class="gads-title-app">Google Ads</span>' +
      '<span class="gads-acct-pill">Shafaex Studio · 482-910-3314</span>' +
      '</span>';

    const rangeWrap = el('div', 'gads-range-seg');
    rangeWrap.setAttribute('role', 'group');
    rangeWrap.setAttribute('aria-label', 'Date range');
    const rangeBtns = new Map();
    for (const d of [7, 14, 30]) {
      const rb = el('button', 'gads-range-btn', d + 'd');
      rb.type = 'button';
      rb.title = 'Last ' + d + ' days';
      rb.setAttribute('aria-label', 'Last ' + d + ' days');
      rb.onclick = () => {
        if (s.days === d) return;
        s.days = d;
        s.hoverIdx = -1;
        syncHeader();
        renderView();
      };
      rangeWrap.append(rb);
      rangeBtns.set(d, rb);
    }

    const resetBtn = el('button', 'ctl gads-head-btn', 'Reset');
    resetBtn.type = 'button';
    resetBtn.title = 'Reset campaigns, budgets and ad copy';
    resetBtn.onclick = () => {
      Object.assign(s, makeDefaultState());
      syncHeader();
      renderNav();
      renderView();
    };
    controls.append(rangeWrap, resetBtn);

    function syncHeader() {
      for (const [d, rb] of rangeBtns.entries()) {
        const on = s.days === d;
        rb.classList.toggle('is-on', on);
        press(rb, on);
      }
    }

    // Workspace shell: left nav rail + main scrollable report viewport
    const app = box(viewer, 'gads-app');
    const navRail = box(app, 'gads-nav');
    const navList = box(navRail, 'gads-nav-list');
    const navItems = [
      { id: 'overview', label: 'Overview', icon: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z' },
      { id: 'campaigns', label: 'Campaigns', icon: 'M4 6h16M4 12h16M4 18h10M18 16l2 2-2 2' },
      { id: 'studio', label: 'Ad studio', icon: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z' },
      { id: 'keywords', label: 'Keywords', icon: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm10 17-4.35-4.35' }
    ];
    const navBtns = new Map();
    for (const item of navItems) {
      const b = el('button', 'gads-nav-btn');
      b.type = 'button';
      b.title = item.label;
      b.setAttribute('aria-label', item.label);
      b.innerHTML = gadsIco(item.icon) + '<span class="gads-nav-lbl">' + item.label + '</span>';
      b.onclick = () => {
        if (s.view === item.id) return;
        s.view = item.id;
        s.hoverIdx = -1;
        renderNav();
        renderView();
      };
      navList.append(b);
      navBtns.set(item.id, b);
    }
    const navFoot = box(navRail, 'gads-nav-foot');
    navFoot.innerHTML =
      '<div class="gads-opt-head"><span>Optimization</span><strong>92.4%</strong></div>' +
      '<div class="gads-opt-bar"><i style="width:92.4%"></i></div>';

    const main = box(app, 'gads-main');

    function renderNav() {
      for (const [id, b] of navBtns.entries()) {
        const on = s.view === id;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-current', on ? 'page' : 'false');
      }
    }

    let repaintChart = noop;

    function paintDualChart(canvas, acct, readoutEl) {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(260, Math.round(rect.width || 620));
      const cssH = Math.max(96, Math.round(rect.height || 124));
      const w = Math.round(cssW * dpr);
      const h = Math.round(cssH * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const c = canvas.getContext('2d');
      c.save();
      c.scale(dpr, dpr);
      c.clearRect(0, 0, cssW, cssH);

      const light = isLight();
      const padL = 42;
      const padR = 42;
      const padT = 10;
      const padB = 22;
      const plotW = cssW - padL - padR;
      const plotH = cssH - padT - padB;
      const k1 = s.primaryMetric;
      const k2 = s.secondaryMetric;
      const m1 = metricMeta[k1];
      const m2 = metricMeta[k2];
      const v1 = acct.series[k1];
      const v2 = acct.series[k2];
      const col1 = light ? m1.color : m1.dark;
      const col2 = light ? m2.color : m2.dark;
      const max1 = Math.max(...v1, 1) * 1.15;
      const max2 = Math.max(...v2, 1) * 1.15;
      const step = v1.length > 1 ? plotW / (v1.length - 1) : 0;
      const xOf = (i) => padL + i * step;
      const y1Of = (v) => padT + plotH - (v / max1) * plotH;
      const y2Of = (v) => padT + plotH - (v / max2) * plotH;

      const gridColor = light ? 'rgba(60,64,67,0.12)' : 'rgba(232,234,237,0.10)';
      const axisColor = light ? '#5f6368' : '#9aa0a6';

      c.font = '500 10px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
      c.textBaseline = 'middle';
      for (let g = 0; g <= 3; g++) {
        const ratio = g / 3;
        const y = Math.round(padT + ratio * plotH) + 0.5;
        c.strokeStyle = gridColor;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(padL, y);
        c.lineTo(cssW - padR, y);
        c.stroke();

        c.fillStyle = axisColor;
        c.textAlign = 'right';
        c.fillText(m1.fmt(max1 * (1 - ratio)), padL - 6, y);
        c.textAlign = 'left';
        c.fillText(m2.fmt(max2 * (1 - ratio)), cssW - padR + 6, y);
      }

      // X axis date labels
      c.textBaseline = 'top';
      c.fillStyle = axisColor;
      const ticks = [0, Math.floor((v1.length - 1) / 2), v1.length - 1];
      ticks.forEach((ti, idx) => {
        c.textAlign = idx === 0 ? 'left' : idx === 2 ? 'right' : 'center';
        c.fillText(acct.labels[ti], xOf(ti), padT + plotH + 7);
      });

      // Area under primary series
      c.beginPath();
      v1.forEach((v, i) => {
        if (i === 0) c.moveTo(xOf(i), y1Of(v));
        else c.lineTo(xOf(i), y1Of(v));
      });
      c.lineTo(xOf(v1.length - 1), padT + plotH);
      c.lineTo(xOf(0), padT + plotH);
      c.closePath();
      const grad = c.createLinearGradient(0, padT, 0, padT + plotH);
      grad.addColorStop(0, col1 + (light ? '28' : '30'));
      grad.addColorStop(1, col1 + '02');
      c.fillStyle = grad;
      c.fill();

      // Secondary series (crisp dashed line)
      c.save();
      c.beginPath();
      v2.forEach((v, i) => {
        if (i === 0) c.moveTo(xOf(i), y2Of(v));
        else c.lineTo(xOf(i), y2Of(v));
      });
      c.setLineDash([5, 4]);
      c.strokeStyle = col2;
      c.lineWidth = 1.9;
      c.lineJoin = 'round';
      c.stroke();
      c.restore();

      // Primary series (solid bold line)
      c.beginPath();
      v1.forEach((v, i) => {
        if (i === 0) c.moveTo(xOf(i), y1Of(v));
        else c.lineTo(xOf(i), y1Of(v));
      });
      c.strokeStyle = col1;
      c.lineWidth = 2.3;
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.stroke();

      // Hover crosshair + dual markers
      const hi = s.hoverIdx >= 0 && s.hoverIdx < v1.length ? s.hoverIdx : v1.length - 1;
      const hx = xOf(hi);
      c.strokeStyle = light ? 'rgba(60,64,67,0.22)' : 'rgba(232,234,237,0.22)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(Math.round(hx) + 0.5, padT);
      c.lineTo(Math.round(hx) + 0.5, padT + plotH);
      c.stroke();

      const drawDot = (x, y, fill) => {
        c.beginPath();
        c.arc(x, y, 4.3, 0, tau);
        c.fillStyle = fill;
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = light ? '#ffffff' : '#20232b';
        c.stroke();
      };
      drawDot(hx, y2Of(v2[hi]), col2);
      drawDot(hx, y1Of(v1[hi]), col1);
      c.restore();

      if (readoutEl) {
        readoutEl.innerHTML =
          '<span class="gads-rd-date">' +
          acct.labels[hi] +
          '</span>' +
          '<span class="gads-rd-item"><i style="background:' +
          col1 +
          '"></i>' +
          m1.label +
          ': <strong>' +
          m1.full(v1[hi]) +
          '</strong></span>' +
          '<span class="gads-rd-item"><i style="background:' +
          col2 +
          '"></i>' +
          m2.label +
          ': <strong>' +
          m2.full(v2[hi]) +
          '</strong></span>' +
          '<span class="gads-rd-roas">ROAS <b>' +
          acct.roas.toFixed(2) +
          'x</b> · CTR <b>' +
          acct.ctr.toFixed(1) +
          '%</b></span>';
      }
    }

    function renderOverview() {
      const acct = computeAccount();
      const light = isLight();

      // Classic 4 Google Ads Metric Cards + Dual-Series Chart Card
      const hero = box(main, 'gads-card gads-hero');
      const kpis = box(hero, 'gads-kpis');
      for (const key of ['clicks', 'impr', 'conv', 'cost']) {
        const meta = metricMeta[key];
        const col = light ? meta.color : meta.dark;
        const isPrimary = s.primaryMetric === key;
        const isSecondary = s.secondaryMetric === key;
        const btn = el('button', 'gads-kpi' + (isPrimary ? ' is-p1' : isSecondary ? ' is-p2' : ''));
        btn.type = 'button';
        btn.style.setProperty('--kcol', col);
        btn.innerHTML =
          '<span class="gads-kpi-top"><span class="gads-kpi-lbl">' +
          meta.label +
          '</span>' +
          (isPrimary
            ? '<span class="gads-kpi-tag">Line 1</span>'
            : isSecondary
              ? '<span class="gads-kpi-tag is-dash">Line 2</span>'
              : '') +
          '</span><strong class="gads-kpi-val">' +
          meta.fmt(acct.totals[key]) +
          '</strong>';
        btn.onclick = () => {
          if (s.primaryMetric === key) return;
          if (s.secondaryMetric === key) {
            s.secondaryMetric = s.primaryMetric;
            s.primaryMetric = key;
          } else {
            s.secondaryMetric = s.primaryMetric;
            s.primaryMetric = key;
          }
          renderView();
        };
        kpis.append(btn);
      }

      const readBar = box(hero, 'gads-readout');
      const chartWrap = box(hero, 'gads-chart-wrap');
      const cv = el('canvas', 'gads-chart-cv');
      chartWrap.append(cv);
      const paint = () => paintDualChart(cv, acct, readBar);
      repaintChart = paint;

      cv.onpointermove = (e) => {
        const rect = cv.getBoundingClientRect();
        const padL = 42;
        const padR = 42;
        const plotW = Math.max(1, rect.width - padL - padR);
        const rel = clamp((e.clientX - rect.left - padL) / plotW, 0, 1);
        const idx = Math.round(rel * (acct.labels.length - 1));
        if (idx !== s.hoverIdx) {
          s.hoverIdx = idx;
          paint();
        }
      };
      cv.onpointerleave = () => {
        if (s.hoverIdx !== -1) {
          s.hoverIdx = -1;
          paint();
        }
      };

      // Quick Campaigns Card below chart
      const campCard = box(main, 'gads-card gads-quick-card');
      const cHead = box(campCard, 'gads-card-head');
      cHead.append(
        el('b', '', 'Active campaigns (' + acct.activeCount + '/' + s.campaigns.length + ')'),
        el('span', 'gads-card-sub', fmtMoney(acct.totals.dailyBudget) + '/day budget · Avg. CPC ' + fmtMoney2(acct.cpc))
      );
      const manageBtn = el('button', 'gads-link-btn', 'Manage all →');
      manageBtn.type = 'button';
      manageBtn.onclick = () => {
        s.view = 'campaigns';
        renderNav();
        renderView();
      };
      cHead.append(manageBtn);

      const qList = box(campCard, 'gads-quick-list');
      acct.campStats.slice(0, 3).forEach((c) => {
        const row = box(qList, 'gads-qrow' + (c.enabled ? '' : ' is-paused'));
        const tog = el('button', 'gads-status-btn' + (c.enabled ? ' is-on' : ''));
        tog.type = 'button';
        tog.title = c.enabled ? 'Pause campaign' : 'Enable campaign';
        tog.innerHTML = '<i></i>' + (c.enabled ? 'Enabled' : 'Paused');
        tog.onclick = () => {
          const orig = s.campaigns.find((x) => x.id === c.id);
          if (orig) orig.enabled = !orig.enabled;
          renderView();
        };
        row.append(
          tog,
          el('span', 'gads-cname', c.name),
          el('span', 'gads-type-pill', c.type),
          el('span', 'gads-qnum', fmtMoney(c.budget) + '/d'),
          el('strong', 'gads-qroas', c.enabled ? c.roas.toFixed(1) + 'x ROAS' : '-')
        );
      });

      requestAnimationFrame(paint);
    }

    function renderCampaigns() {
      const acct = computeAccount();

      const strip = box(main, 'gads-stat-strip');
      for (const [lbl, val, sub] of [
        ['Active campaigns', acct.activeCount + ' of ' + s.campaigns.length, 'Live delivery'],
        ['Daily budget', fmtMoney(acct.totals.dailyBudget) + '/day', 'Click +/- to adjust'],
        ['Blended CPC', fmtMoney2(acct.cpc), 'CTR ' + acct.ctr.toFixed(1) + '%'],
        ['Blended ROAS', acct.roas.toFixed(2) + 'x', fmtInt(acct.totals.conv) + ' conversions']
      ]) {
        const c = box(strip, 'gads-card gads-stat');
        c.innerHTML = '<span>' + lbl + '</span><strong>' + val + '</strong><small>' + sub + '</small>';
      }

      const card = box(main, 'gads-card gads-table-card');
      const head = box(card, 'gads-card-head');
      head.append(el('b', '', 'Campaigns'), el('span', 'gads-card-sub', 'Toggle status or adjust daily budgets live'));

      const tblWrap = box(card, 'gads-tbl-wrap');
      const table = el('table', 'gads-table');
      table.innerHTML =
        '<thead><tr><th>Status</th><th>Campaign</th><th>Type</th><th class="num">Budget / day</th><th class="num">Clicks</th><th class="num">Avg. CPC</th><th class="num">Conv.</th><th class="num">ROAS</th></tr></thead>';
      const tbody = el('tbody');

      acct.campStats.forEach((c) => {
        const orig = s.campaigns.find((x) => x.id === c.id);
        const tr = el('tr', c.enabled ? '' : 'is-paused');

        const tdSt = el('td');
        const tog = el('button', 'gads-status-btn' + (c.enabled ? ' is-on' : ''));
        tog.type = 'button';
        tog.innerHTML = '<i></i>' + (c.enabled ? 'Enabled' : 'Paused');
        tog.onclick = () => {
          orig.enabled = !orig.enabled;
          renderView();
        };
        tdSt.append(tog);

        const tdName = el('td');
        tdName.append(el('span', 'gads-cname', c.name));

        const tdType = el('td');
        tdType.append(el('span', 'gads-type-pill', c.type));

        const tdBud = el('td', 'num');
        const stepWrap = el('div', 'gads-stepper');
        const minus = el('button', 'gads-step-btn', '−');
        minus.type = 'button';
        minus.setAttribute('aria-label', 'Decrease budget for ' + c.name);
        minus.onclick = () => {
          orig.budget = clamp(orig.budget - 5, 10, 200);
          renderView();
        };
        const valSpan = el('span', '', fmtMoney(c.budget));
        const plus = el('button', 'gads-step-btn', '+');
        plus.type = 'button';
        plus.setAttribute('aria-label', 'Increase budget for ' + c.name);
        plus.onclick = () => {
          orig.budget = clamp(orig.budget + 5, 10, 200);
          renderView();
        };
        stepWrap.append(minus, valSpan, plus);
        tdBud.append(stepWrap);

        const tdClicks = el('td', 'num', c.enabled ? fmtInt(c.clicks) : '0');
        const tdCpc = el('td', 'num', c.enabled ? fmtMoney2(c.cpc) : '-');
        const tdConv = el('td', 'num', c.enabled ? fmtInt(c.conv) : '0');
        const tdRoas = el('td', 'num');
        tdRoas.innerHTML = c.enabled ? '<strong class="gads-roas-hi">' + c.roas.toFixed(1) + 'x</strong>' : '-';

        tr.append(tdSt, tdName, tdType, tdBud, tdClicks, tdCpc, tdConv, tdRoas);
        tbody.append(tr);
      });

      table.append(tbody);
      tblWrap.append(table);
    }

    function renderStudio() {
      const ad = s.ad;
      const topBar = box(main, 'gads-card gads-studio-bar');
      const leftB = box(topBar, 'gads-studio-left');
      leftB.append(el('b', '', 'Responsive search ad'));
      const presetRow = box(leftB, 'gads-chip-row');
      for (const [key, preset] of Object.entries(adPresets)) {
        const b = el('button', 'gads-chip' + (ad.preset === key ? ' is-on' : ''), preset.label);
        b.type = 'button';
        b.onclick = () => {
          Object.assign(ad, preset, { preset: key });
          renderView();
        };
        presetRow.append(b);
      }

      const rightB = box(topBar, 'gads-studio-right');
      const slBtn = el('button', 'gads-chip' + (ad.showSitelinks ? ' is-on' : ''), 'Sitelinks');
      slBtn.type = 'button';
      slBtn.onclick = () => {
        ad.showSitelinks = !ad.showSitelinks;
        renderView();
      };
      const devSeg = box(rightB, 'gads-seg');
      for (const [id, lbl] of [
        ['desktop', 'Desktop'],
        ['mobile', 'Mobile']
      ]) {
        const b = el('button', 'gads-seg-btn' + (ad.device === id ? ' is-on' : ''), lbl);
        b.type = 'button';
        b.onclick = () => {
          if (ad.device === id) return;
          ad.device = id;
          renderView();
        };
        devSeg.append(b);
      }
      rightB.prepend(slBtn);

      const grid = box(main, 'gads-studio-grid');
      const formCard = box(grid, 'gads-card gads-form-card');
      const prevCol = box(grid, 'gads-prev-col');

      // Strength Meter Card
      const strCard = box(prevCol, 'gads-card gads-str-card');
      const strRing = el('div', 'gads-ring');
      const strMeta = box(strCard, 'gads-str-meta');
      const strLbl = el('strong', '', '');
      const strHint = el('span', '', '');
      strMeta.append(el('small', '', 'Ad strength'), strLbl, strHint);
      strCard.prepend(strRing);

      // Live Google Search SERP Preview Card
      const serpCard = box(prevCol, 'gads-card gads-serp-card' + (ad.device === 'mobile' ? ' is-mobile' : ''));
      const serpInner = box(serpCard, 'gads-serp-inner');

      function updatePreview() {
        const { score, label } = computeAdStrength(ad);
        const circ = 2 * Math.PI * 16;
        const dash = ((score / 100) * circ).toFixed(1);
        const ringCol =
          score >= 85 ? 'var(--gads-green)' : score >= 68 ? 'var(--gads-blue)' : score >= 45 ? 'var(--gads-amber)' : 'var(--gads-red)';
        strRing.innerHTML =
          '<svg viewBox="0 0 40 40" aria-hidden="true">' +
          '<circle class="gads-ring-bg" cx="20" cy="20" r="16"/>' +
          '<circle class="gads-ring-fg" cx="20" cy="20" r="16" style="stroke:' +
          ringCol +
          ';stroke-dasharray:' +
          dash +
          ' ' +
          circ.toFixed(1) +
          '"/>' +
          '</svg><span>' +
          score +
          '</span>';
        strLbl.textContent = label;
        strLbl.style.color = ringCol;
        strHint.textContent =
          score >= 85
            ? 'Strong headlines, clear copy & sitelinks'
            : 'Add unique headlines & fuller descriptions';

        const heads = [ad.h1, ad.h2, ad.h3].map((x) => x.trim()).filter(Boolean);
        const descs = [ad.d1, ad.d2].map((x) => x.trim()).filter(Boolean);
        const pathTail = [ad.path1, ad.path2].map((x) => x.trim()).filter(Boolean).join(' › ');

        serpInner.replaceChildren();
        serpInner.append(el('div', 'gads-spons', 'Sponsored'));

        const siteRow = box(serpInner, 'gads-serp-site');
        siteRow.innerHTML =
          '<span class="gads-serp-fav">' +
          (ad.domain[0] || 'S').toUpperCase() +
          '</span><div class="gads-serp-url"><b>' +
          ad.domain +
          '</b><span>https://' +
          ad.domain +
          (pathTail ? ' › ' + pathTail : '') +
          '</span></div>';

        const hEl = el('div', 'gads-serp-h', heads.join(' | ') || 'Add a headline to preview');
        const dEl = el('p', 'gads-serp-d', descs.join(' ') || 'Add ad description text.');
        serpInner.append(hEl, dEl);

        if (ad.showSitelinks && ad.sitelinks?.length) {
          const slWrap = box(serpInner, 'gads-serp-sl');
          ad.sitelinks.forEach((txt) => {
            slWrap.append(el('span', 'gads-sl-link', txt));
          });
        }
      }

      const fields = [
        ['h1', 'Headline 1', 30, false],
        ['h2', 'Headline 2', 30, false],
        ['h3', 'Headline 3', 30, false],
        ['d1', 'Description 1', 90, true],
        ['d2', 'Description 2', 90, true]
      ];
      fields.forEach(([key, lbl, max, isArea]) => {
        const fld = box(formCard, 'gads-field');
        const r = box(fld, 'gads-field-head');
        const count = el('span', 'gads-count', ad[key].length + '/' + max);
        r.append(el('label', '', lbl), count);
        const inp = el(isArea ? 'textarea' : 'input', isArea ? 'gads-textarea' : 'gads-input');
        inp.setAttribute('aria-label', lbl);
        inp.maxLength = max;
        inp.value = ad[key];
        if (isArea) inp.rows = 2;
        inp.oninput = () => {
          ad[key] = inp.value;
          count.textContent = inp.value.length + '/' + max;
          updatePreview();
        };
        fld.append(inp);
      });

      updatePreview();
    }

    function renderKeywords() {
      const card = box(main, 'gads-card gads-table-card');
      const head = box(card, 'gads-card-head gads-kw-head');

      const search = el('input', 'gads-input gads-kw-search');
      search.type = 'search';
      search.placeholder = 'Filter keywords…';
      search.setAttribute('aria-label', 'Filter keywords');
      search.value = s.kwQuery;
      search.oninput = () => {
        s.kwQuery = search.value;
        renderKwRows();
      };

      const chips = box(head, 'gads-chip-row');
      for (const m of ['All', 'Exact', 'Phrase', 'Broad']) {
        const b = el('button', 'gads-chip' + (s.kwMatchFilter === m ? ' is-on' : ''), m);
        b.type = 'button';
        b.onclick = () => {
          s.kwMatchFilter = m;
          renderView();
        };
        chips.append(b);
      }
      head.prepend(search);

      // Interactive "+ Add keyword" row
      const addForm = el('form', 'gads-kw-add');
      const addInput = el('input', 'gads-input gads-kw-new');
      addInput.type = 'text';
      addInput.placeholder = 'Add keyword (e.g. macos ui design)…';
      addInput.setAttribute('aria-label', 'New keyword');
      const addBtn = el('button', 'gads-add-btn', '+ Add keyword');
      addBtn.type = 'submit';
      addForm.append(addInput, addBtn);
      addForm.onsubmit = (e) => {
        e.preventDefault();
        const txt = addInput.value.trim().toLowerCase();
        if (!txt) return;
        s.keywords.unshift({
          id: 'k' + Date.now(),
          text: txt,
          match: s.kwMatchFilter === 'All' ? 'Phrase' : s.kwMatchFilter,
          enabled: true,
          qs: 8,
          clicks: 84,
          ctr: 6.9,
          cpc: 0.48,
          conv: 6
        });
        addInput.value = '';
        renderKwRows();
      };
      card.append(addForm);

      const tblWrap = box(card, 'gads-tbl-wrap');
      const formatKw = (text, match) =>
        match === 'Exact' ? '[' + text + ']' : match === 'Phrase' ? '"' + text + '"' : text;
      const matchCycle = { Exact: 'Phrase', Phrase: 'Broad', Broad: 'Exact' };

      function renderKwRows() {
        const qStr = s.kwQuery.trim().toLowerCase();
        const rows = s.keywords.filter(
          (k) => (s.kwMatchFilter === 'All' || k.match === s.kwMatchFilter) && (!qStr || k.text.includes(qStr))
        );
        tblWrap.replaceChildren();
        const table = el('table', 'gads-table');
        table.innerHTML =
          '<thead><tr><th>Status</th><th>Keyword</th><th>Match</th><th class="num">Quality</th><th class="num">Clicks</th><th class="num">CTR</th><th class="num">Avg. CPC</th><th class="num">Conv.</th></tr></thead>';
        const tbody = el('tbody');
        if (!rows.length) {
          const tr = el('tr');
          tr.innerHTML = '<td colspan="8" class="gads-empty">No keywords match your filter.</td>';
          tbody.append(tr);
        } else {
          rows.forEach((k) => {
            const tr = el('tr', k.enabled ? '' : 'is-paused');

            const tdSt = el('td');
            const tog = el('button', 'gads-status-btn' + (k.enabled ? ' is-on' : ''));
            tog.type = 'button';
            tog.innerHTML = '<i></i>' + (k.enabled ? 'Eligible' : 'Paused');
            tog.onclick = () => {
              k.enabled = !k.enabled;
              renderKwRows();
            };
            tdSt.append(tog);

            const tdKw = el('td');
            tdKw.append(el('span', 'gads-mono', formatKw(k.text, k.match)));

            const tdMatch = el('td');
            const mBtn = el('button', 'gads-type-pill is-btn', k.match);
            mBtn.type = 'button';
            mBtn.title = 'Click to cycle match type';
            mBtn.onclick = () => {
              k.match = matchCycle[k.match];
              renderKwRows();
            };
            tdMatch.append(mBtn);

            const tdQs = el('td', 'num');
            const qsCls = k.qs >= 8 ? 'is-hi' : k.qs >= 6 ? 'is-mid' : 'is-lo';
            tdQs.innerHTML = '<span class="gads-qs ' + qsCls + '">' + k.qs + '/10</span>';

            tr.append(
              tdSt,
              tdKw,
              tdMatch,
              tdQs,
              el('td', 'num', fmtInt(k.clicks)),
              el('td', 'num', k.ctr.toFixed(1) + '%'),
              el('td', 'num', fmtMoney2(k.cpc)),
              el('td', 'num', String(k.conv))
            );
            tbody.append(tr);
          });
        }
        table.append(tbody);
        tblWrap.append(table);
      }

      renderKwRows();
    }

    function renderView() {
      repaintChart = noop;
      main.replaceChildren();
      main.scrollTop = 0;
      if (s.view === 'overview') renderOverview();
      else if (s.view === 'campaigns') renderCampaigns();
      else if (s.view === 'studio') renderStudio();
      else renderKeywords();
    }

    const themeObs = new MutationObserver(() => {
      if (s.view === 'overview') renderView();
    });
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    let lastBig = panel.classList.contains('big');
    const resizeObs = new ResizeObserver(() => {
      const nowBig = panel.classList.contains('big');
      if (nowBig !== lastBig) {
        lastBig = nowBig;
        requestAnimationFrame(() => repaintChart());
      }
    });
    resizeObs.observe(panel);

    setEsc(() => {
      if (s.view === 'keywords' && (s.kwQuery || s.kwMatchFilter !== 'All')) {
        s.kwQuery = '';
        s.kwMatchFilter = 'All';
        renderView();
        return true;
      }
      return false;
    });

    setCleanup(() => {
      themeObs.disconnect();
      resizeObs.disconnect();
    });

    syncHeader();
    renderNav();
    renderView();
  }
  function meta(winCtx) {
    const { panel, viewer, controls, title, setCleanup, setEsc } = winCtx;
    const mbsIco = (d) =>
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
      d +
      '"/></svg>';
    const metaMarkSvg =
      '<svg class="mbs-mark" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M5.2 16.5c-1.8 0-3-1.4-3-3.6 0-3.2 2.2-6.4 4.8-6.4 2 0 3.4 1.6 5 4.4 1.6-2.8 3-4.4 5-4.4 2.6 0 4.8 3.2 4.8 6.4 0 2.2-1.2 3.6-3 3.6-1.9 0-3.3-1.5-5.2-4.6l-1.6-2.6-1.6 2.6c-1.9 3.1-3.3 4.6-5.2 4.6Z" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>';

    const studioPalettes = {
      Terracotta: {
        bg: ['#d8b399', '#ffeece', '#986755'],
        table: '#dda97f',
        mug: ['#7a2d1b', '#ec8655', '#b34626'],
        inside: '#4f281e',
        speckle: '#3f211978',
        swatch: '#c85a32'
      },
      Sage: {
        bg: ['#c7d2c0', '#eef3e7', '#8fa189'],
        table: '#b9c6b1',
        mug: ['#3b4e39', '#b8c491', '#506048'],
        inside: '#2b3929',
        speckle: '#24302266',
        swatch: '#6b8562'
      },
      Cobalt: {
        bg: ['#b8c7dd', '#eaf1fa', '#7f93b2'],
        table: '#a3b5cf',
        mug: ['#1b3564', '#6d99e3', '#2b4f94'],
        inside: '#142442',
        speckle: '#0e1d3666',
        swatch: '#2d5ab0'
      },
      Sandstone: {
        bg: ['#ddd5ca', '#faf6f0', '#b4a89a'],
        table: '#cec3b5',
        mug: ['#7d6f61', '#ebe2d5', '#a99b8c'],
        inside: '#574d43',
        speckle: '#4b403455',
        swatch: '#b8a895'
      }
    };

    function paintStudioArt(canvas, tone) {
      const p = studioPalettes[tone] || studioPalettes.Terracotta;
      const c = canvas.getContext('2d');
      const r = seed(71 + tone.length * 13);
      c.clearRect(0, 0, 560, 420);
      paintRect(c, 0, 0, 560, 420, gradient(c, 0, 0, 550, 380, ...p.bg));
      path(c, 'M0 248L560 76V420H0Z', p.table);
      // Soft window sunlight beam
      c.save();
      c.fillStyle = 'rgba(255,255,255,0.16)';
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(250, 0);
      c.lineTo(130, 420);
      c.lineTo(0, 420);
      c.closePath();
      c.fill();
      c.restore();

      c.save();
      c.shadowColor = 'rgba(38,18,8,0.44)';
      c.shadowOffsetX = 44;
      c.shadowOffsetY = 24;
      c.shadowBlur = 22;
      c.lineWidth = 30;
      c.strokeStyle = p.mug[2];
      c.beginPath();
      c.arc(392, 224, 68, 0, tau);
      c.stroke();
      paintRect(c, 126, 114, 256, 220, gradient(c, 126, 0, 382, 0, ...p.mug), 46);
      c.restore();

      for (let i = 0; i < 520; i++) {
        disk(c, 134 + r() * 240, 134 + r() * 182, 1.7 * r(), p.speckle);
      }
      c.beginPath();
      c.ellipse(254, 130, 128, 42, 0, 0, tau);
      c.fillStyle = p.inside;
      c.fill();
      c.lineWidth = 9;
      c.strokeStyle = p.mug[1];
      c.stroke();
    }

    const dates14 = [
      'Jan 1', 'Jan 2', 'Jan 3', 'Jan 4', 'Jan 5', 'Jan 6', 'Jan 7',
      'Jan 8', 'Jan 9', 'Jan 10', 'Jan 11', 'Jan 12', 'Jan 13', 'Jan 14'
    ];
    const igReach14 = [1420, 1680, 1540, 1890, 2120, 2480, 2310, 1980, 2260, 2640, 2890, 2540, 3020, 3280];
    const fbReach14 = [860, 920, 890, 1040, 1180, 1260, 1140, 1090, 1210, 1340, 1460, 1290, 1520, 1640];

    function makeDefaultState() {
      return {
        view: 'composer',
        caption: 'Out of the kiln this morning. Our speckled terracotta mugs are back on the shelf. #ceramics #handmade',
        tone: 'Terracotta',
        previewPlatform: 'Instagram',
        pubIG: true,
        pubFB: true,
        scheduleMode: 'now',
        scheduleSlot: 'Today · 6:30 PM',
        liked: false,
        likeCount: 284,
        toast: '',
        plannerSelected: 'p2',
        posts: [
          { id: 'p1', day: 0, dayLbl: 'Mon', time: '10:00 AM', title: 'Kiln unload reel', platforms: ['IG', 'FB'], status: 'Published', tone: 'Terracotta', reach: 4280, eng: 6.8 },
          { id: 'p2', day: 2, dayLbl: 'Wed', time: '2:15 PM', title: 'Sage glaze close-up', platforms: ['IG'], status: 'Published', tone: 'Sage', reach: 3190, eng: 7.4 },
          { id: 'p3', day: 4, dayLbl: 'Fri', time: '6:00 PM', title: 'Weekend studio hours', platforms: ['IG', 'FB'], status: 'Scheduled', tone: 'Sandstone', reach: 0, eng: 0 },
          { id: 'p4', day: 5, dayLbl: 'Sat', time: '11:30 AM', title: 'Cobalt pitcher drop', platforms: ['IG', 'FB'], status: 'Scheduled', tone: 'Cobalt', reach: 0, eng: 0 }
        ],
        inboxFilter: 'All',
        activeThread: 't1',
        threads: [
          {
            id: 't1',
            name: 'Maya Lin',
            handle: '@mayalin.home',
            channel: 'IG',
            unread: true,
            time: '2m',
            messages: [
              { from: 'them', text: 'Hi! Are the speckled terracotta mugs dishwasher safe?', time: '2:14 PM' },
              { from: 'me', text: 'Hey Maya! Yes - fired to cone 6, totally dishwasher and microwave safe.', time: '2:16 PM' },
              { from: 'them', text: 'Amazing! Do you ship a set of 4 to Toronto?', time: '2:18 PM' }
            ]
          },
          {
            id: 't2',
            name: 'Daniel Cho',
            handle: 'Messenger',
            channel: 'FB',
            unread: true,
            time: '18m',
            messages: [
              { from: 'them', text: 'Saw your Friday studio post - do we need to book ahead for Saturday pickup?', time: '1:58 PM' }
            ]
          },
          {
            id: 't3',
            name: 'Nadia Rahman',
            handle: '@nadia.studio',
            channel: 'IG',
            unread: false,
            time: '1h',
            messages: [
              { from: 'them', text: 'Love the new sage glaze! Would you do a custom batch of 24 cups for our cafe?', time: '1:05 PM' },
              { from: 'me', text: 'Thank you Nadia! Yes, we take wholesale cafe orders - sending our line sheet shortly.', time: '1:12 PM' }
            ]
          },
          {
            id: 't4',
            name: 'Tomás Rivera',
            handle: 'Messenger',
            channel: 'FB',
            unread: false,
            time: '3h',
            messages: [
              { from: 'them', text: 'My cobalt pitcher just arrived packed super securely. Thanks!', time: '11:20 AM' }
            ]
          }
        ],
        insDays: 14,
        insChannel: 'All',
        insHover: -1
      };
    }

    const s =
      sessions.meta && sessions.meta.posts && sessions.meta.threads
        ? sessions.meta
        : (sessions.meta = makeDefaultState());

    const fmtInt = (n) => Math.round(n).toLocaleString('en-US');
    const fmtShort = (n) => {
      if (n >= 10000) return (n / 1000).toFixed(1) + 'K';
      if (n >= 1000) return (n / 1000).toFixed(2).replace(/0$/, '') + 'K';
      return String(Math.round(n));
    };
    const isLight = () => document.documentElement.dataset.theme === 'light';

    // Header chrome
    title.innerHTML =
      '<span class="mbs-title-wrap">' +
      metaMarkSvg +
      '<span class="mbs-title-app">Meta Business Suite</span>' +
      '<span class="mbs-acct-pill">Studio Clay · IG &amp; FB</span>' +
      '</span>';

    const createBtn = el('button', 'ctl mbs-create-btn', '+ Create post');
    createBtn.type = 'button';
    createBtn.onclick = () => {
      s.view = 'composer';
      renderNav();
      renderView();
    };

    const resetBtn = el('button', 'ctl mbs-head-btn', 'Reset');
    resetBtn.type = 'button';
    resetBtn.title = 'Reset draft, planner, inbox and insights';
    resetBtn.onclick = () => {
      Object.assign(s, makeDefaultState());
      renderNav();
      renderView();
    };
    controls.append(createBtn, resetBtn);

    // Workspace shell: left nav rail + main viewport
    const app = box(viewer, 'mbs-app');
    const navRail = box(app, 'mbs-nav');
    const navList = box(navRail, 'mbs-nav-list');
    const navItems = [
      { id: 'composer', label: 'Create post', short: 'Composer', icon: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z' },
      { id: 'planner', label: 'Planner', short: 'Planner', icon: 'M4 6h16v14H4zM8 3v4M16 3v4M4 11h16' },
      { id: 'inbox', label: 'Inbox', short: 'Inbox', icon: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' },
      { id: 'insights', label: 'Insights', short: 'Insights', icon: 'M3 3v18h18M7 15l4-4 3 3 6-6' }
    ];
    const navBtns = new Map();
    let unreadBadge = null;
    for (const item of navItems) {
      const b = el('button', 'mbs-nav-btn');
      b.type = 'button';
      b.title = item.label;
      b.setAttribute('aria-label', item.label);
      b.innerHTML = mbsIco(item.icon) + '<span class="mbs-nav-lbl">' + item.short + '</span>';
      if (item.id === 'inbox') {
        unreadBadge = el('span', 'mbs-badge', '2');
        b.append(unreadBadge);
      }
      b.onclick = () => {
        if (s.view === item.id) return;
        s.view = item.id;
        s.insHover = -1;
        renderNav();
        renderView();
      };
      navList.append(b);
      navBtns.set(item.id, b);
    }

    const navFoot = box(navRail, 'mbs-nav-foot');
    navFoot.innerHTML =
      '<div class="mbs-conn"><span class="mbs-plat is-ig">IG</span><span>@studioclay</span></div>' +
      '<div class="mbs-conn"><span class="mbs-plat is-fb">FB</span><span>Studio Clay</span></div>';

    const main = box(app, 'mbs-main');

    function syncUnread() {
      const n = s.threads.filter((t) => t.unread).length;
      if (unreadBadge) {
        unreadBadge.textContent = String(n);
        unreadBadge.hidden = n === 0;
      }
    }

    function renderNav() {
      for (const [id, b] of navBtns.entries()) {
        const on = s.view === id;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-current', on ? 'page' : 'false');
      }
      syncUnread();
    }

    let repaintInsights = noop;
    let toastTimer = null;

    function formatCaptionHtml(txt) {
      const safe = txt.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return safe.replace(/(#[a-zA-Z0-9_]+)/g, '<span class="mbs-hash">$1</span>');
    }

    function renderComposer() {
      const grid = box(main, 'mbs-comp-grid');

      // Left Column: Post Editor
      const form = box(grid, 'mbs-card mbs-editor');

      const pubRow = box(form, 'mbs-sec');
      pubRow.append(el('span', 'mbs-sec-lbl', 'Post to'));
      const destRow = box(pubRow, 'mbs-chip-row');
      const igTog = el('button', 'mbs-dest-btn' + (s.pubIG ? ' is-on' : ''));
      igTog.type = 'button';
      igTog.innerHTML = '<span class="mbs-plat is-ig">IG</span>@studioclay';
      igTog.onclick = () => {
        if (s.pubIG && !s.pubFB) return;
        s.pubIG = !s.pubIG;
        if (!s.pubIG && s.previewPlatform === 'Instagram') s.previewPlatform = 'Facebook';
        renderView();
      };
      const fbTog = el('button', 'mbs-dest-btn' + (s.pubFB ? ' is-on' : ''));
      fbTog.type = 'button';
      fbTog.innerHTML = '<span class="mbs-plat is-fb">FB</span>Studio Clay';
      fbTog.onclick = () => {
        if (s.pubFB && !s.pubIG) return;
        s.pubFB = !s.pubFB;
        if (!s.pubFB && s.previewPlatform === 'Facebook') s.previewPlatform = 'Instagram';
        renderView();
      };
      destRow.append(igTog, fbTog);

      // Artwork tone swatches
      const artSec = box(form, 'mbs-sec');
      artSec.append(el('span', 'mbs-sec-lbl', 'Studio media'));
      const toneRow = box(artSec, 'mbs-chip-row');
      for (const [name, pal] of Object.entries(studioPalettes)) {
        const tb = el('button', 'mbs-tone-btn' + (s.tone === name ? ' is-on' : ''));
        tb.type = 'button';
        tb.innerHTML = '<i style="background:' + pal.swatch + '"></i>' + name;
        tb.onclick = () => {
          s.tone = name;
          paintStudioArt(artCanvas, s.tone);
          toneRow.querySelectorAll('.mbs-tone-btn').forEach((n) => n.classList.remove('is-on'));
          tb.classList.add('is-on');
        };
        toneRow.append(tb);
      }

      // Caption textarea + quick insert chips
      const capSec = box(form, 'mbs-sec mbs-sec-grow');
      const capHead = box(capSec, 'mbs-field-head');
      const capCount = el('span', 'mbs-count', s.caption.length + '/2200');
      capHead.append(el('span', 'mbs-sec-lbl', 'Text & hashtags'), capCount);
      const text = el('textarea', 'mbs-textarea');
      text.setAttribute('aria-label', 'Post caption');
      text.maxLength = 2200;
      text.value = s.caption;
      capSec.append(text);

      const tagRow = box(capSec, 'mbs-chip-row');
      for (const tag of ['+ #studioclay', '+ #stoneware', '+ #kyotocraft', '+ Shop link']) {
        const addVal = tag === '+ Shop link' ? 'Link in bio → studioclay.example' : tag.slice(2);
        const hb = el('button', 'mbs-chip', tag);
        hb.type = 'button';
        hb.onclick = () => {
          if (!s.caption.includes(addVal)) {
            s.caption = (s.caption.trim() + ' ' + addVal).trim();
            text.value = s.caption;
            capCount.textContent = s.caption.length + '/2200';
            updateCaptionPreview();
          }
        };
        tagRow.append(hb);
      }

      // Scheduling & Publish Footer
      const pubFoot = box(form, 'mbs-pub-foot');
      const modeSeg = box(pubFoot, 'mbs-seg');
      for (const [id, lbl] of [
        ['now', 'Publish now'],
        ['schedule', 'Schedule']
      ]) {
        const mb = el('button', 'mbs-seg-btn' + (s.scheduleMode === id ? ' is-on' : ''), lbl);
        mb.type = 'button';
        mb.onclick = () => {
          s.scheduleMode = id;
          renderView();
        };
        modeSeg.append(mb);
      }
      if (s.scheduleMode === 'schedule') {
        const slotBtn = el('button', 'mbs-chip is-on', s.scheduleSlot);
        slotBtn.type = 'button';
        slotBtn.title = 'Click to change schedule slot';
        const slots = ['Today · 6:30 PM', 'Tomorrow · 10:00 AM', 'Sun · 5:00 PM'];
        slotBtn.onclick = () => {
          s.scheduleSlot = slots[(slots.indexOf(s.scheduleSlot) + 1) % slots.length];
          slotBtn.textContent = s.scheduleSlot;
        };
        pubFoot.append(slotBtn);
      }
      const goBtn = el('button', 'mbs-primary-btn', s.scheduleMode === 'schedule' ? 'Schedule' : 'Publish');
      goBtn.type = 'button';
      goBtn.onclick = () => {
        const plats = [];
        if (s.pubIG) plats.push('IG');
        if (s.pubFB) plats.push('FB');
        const shortTitle = (s.caption.split(/[.!?\n]/)[0] || 'New studio post').trim().slice(0, 28);
        const dayIdx = s.scheduleMode === 'schedule' ? 6 : 3;
        const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const newPost = {
          id: 'p' + Date.now(),
          day: dayIdx,
          dayLbl: dayNames[dayIdx],
          time: s.scheduleMode === 'schedule' ? s.scheduleSlot.split('·')[1]?.trim() || '6:30 PM' : 'Just now',
          title: shortTitle,
          platforms: plats,
          status: s.scheduleMode === 'schedule' ? 'Scheduled' : 'Published',
          tone: s.tone,
          reach: s.scheduleMode === 'schedule' ? 0 : 1240,
          eng: s.scheduleMode === 'schedule' ? 0 : 8.2
        };
        s.posts.push(newPost);
        s.plannerSelected = newPost.id;
        s.toast =
          (s.scheduleMode === 'schedule' ? 'Scheduled to Planner (' + s.scheduleSlot + ')' : 'Published to ' + plats.join(' & '));
        renderView();
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
          s.toast = '';
          const tEl = main.querySelector('.mbs-toast');
          if (tEl) tEl.remove();
        }, 3200);
      };
      pubFoot.append(goBtn);

      if (s.toast) {
        const toast = box(form, 'mbs-toast');
        toast.innerHTML = '<span>✓ ' + s.toast + '</span>';
        const viewBtn = el('button', 'mbs-link-btn', 'View in Planner →');
        viewBtn.type = 'button';
        viewBtn.onclick = () => {
          s.view = 'planner';
          renderNav();
          renderView();
        };
        toast.append(viewBtn);
      }

      // Right Column: Live Feed Preview Card
      const prevWrap = box(grid, 'mbs-card mbs-prev-card');
      const prevHead = box(prevWrap, 'mbs-card-head');
      prevHead.append(el('b', '', 'Feed preview'));
      const pSeg = box(prevHead, 'mbs-seg');
      for (const plat of ['Instagram', 'Facebook']) {
        const pb = el('button', 'mbs-seg-btn' + (s.previewPlatform === plat ? ' is-on' : ''), plat);
        pb.type = 'button';
        pb.onclick = () => {
          if (s.previewPlatform === plat) return;
          s.previewPlatform = plat;
          renderView();
        };
        pSeg.append(pb);
      }

      const feed = box(prevWrap, 'mbs-feed' + (s.previewPlatform === 'Instagram' ? ' is-ig' : ' is-fb'));
      const fHead = box(feed, 'mbs-feed-head');
      fHead.innerHTML =
        '<span class="mbs-avatar' +
        (s.previewPlatform === 'Instagram' ? ' is-ig-ring' : '') +
        '">SC</span>' +
        '<div class="mbs-feed-meta"><b>' +
        (s.previewPlatform === 'Instagram' ? 'studioclay' : 'Studio Clay') +
        '</b><span>' +
        (s.previewPlatform === 'Instagram' ? 'Kyoto Ceramics Studio' : 'Just now · Public') +
        '</span></div>';

      const artCanvas = surface(560, 420);
      artCanvas.className = 'mbs-art-cv';
      paintStudioArt(artCanvas, s.tone);

      const capBlock = el('p', 'mbs-feed-cap');
      function updateCaptionPreview() {
        const prefix = s.previewPlatform === 'Instagram' ? '<b>studioclay</b> ' : '';
        capBlock.innerHTML = prefix + formatCaptionHtml(s.caption || 'Write a caption to preview…');
      }
      updateCaptionPreview();

      const actBar = box(feed, 'mbs-feed-acts');
      const likeBtn = el('button', 'mbs-act-btn' + (s.liked ? ' is-liked' : ''));
      likeBtn.type = 'button';
      const syncLike = () => {
        likeBtn.classList.toggle('is-liked', s.liked);
        likeBtn.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.4 4.7 13.5a4.8 4.8 0 0 1 6.8-6.8L12 7.3l.5-.6a4.8 4.8 0 0 1 6.8 6.8Z"/></svg><span>' +
          (s.likeCount + (s.liked ? 1 : 0)) +
          '</span>';
      };
      likeBtn.onclick = () => {
        s.liked = !s.liked;
        syncLike();
      };
      syncLike();
      const cmtBtn = el('span', 'mbs-act-stat', '18 comments');
      const shrBtn = el('span', 'mbs-act-stat', s.previewPlatform === 'Instagram' ? 'Save' : '9 shares');
      actBar.append(likeBtn, cmtBtn, shrBtn);

      if (s.previewPlatform === 'Instagram') {
        feed.append(artCanvas, actBar, capBlock);
      } else {
        feed.append(capBlock, artCanvas, actBar);
      }

      text.oninput = () => {
        s.caption = text.value;
        capCount.textContent = text.value.length + '/2200';
        updateCaptionPreview();
      };
    }

    function renderPlanner() {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const top = box(main, 'mbs-card mbs-plan-bar');
      const publishedN = s.posts.filter((p) => p.status === 'Published').length;
      const schedN = s.posts.filter((p) => p.status === 'Scheduled').length;
      top.innerHTML =
        '<div><b>Weekly content planner</b><span class="mbs-card-sub">' +
        publishedN +
        ' published · ' +
        schedN +
        ' scheduled this week</span></div>';
      const newBtn = el('button', 'mbs-primary-btn', '+ Schedule post');
      newBtn.type = 'button';
      newBtn.onclick = () => {
        s.scheduleMode = 'schedule';
        s.view = 'composer';
        renderNav();
        renderView();
      };
      top.append(newBtn);

      const cal = box(main, 'mbs-cal-grid');
      days.forEach((dayName, idx) => {
        const col = box(cal, 'mbs-card mbs-cal-day');
        const dh = box(col, 'mbs-cal-head');
        dh.innerHTML = '<span>' + dayName + '</span><small>Jan ' + (12 + idx) + '</small>';
        const items = s.posts.filter((p) => p.day === idx);
        const list = box(col, 'mbs-cal-items');
        if (!items.length) {
          list.append(el('span', 'mbs-cal-empty', 'Open slot'));
        } else {
          items.forEach((post) => {
            const card = el('button', 'mbs-cal-post' + (s.plannerSelected === post.id ? ' is-sel' : ''));
            card.type = 'button';
            const pal = studioPalettes[post.tone] || studioPalettes.Terracotta;
            card.innerHTML =
              '<div class="mbs-cp-top"><i class="mbs-cp-dot" style="background:' +
              pal.swatch +
              '"></i><span>' +
              post.time +
              '</span></div>' +
              '<strong>' +
              post.title +
              '</strong>' +
              '<div class="mbs-cp-tags">' +
              post.platforms.map((pl) => '<span class="mbs-plat ' + (pl === 'IG' ? 'is-ig' : 'is-fb') + '">' + pl + '</span>').join('') +
              '<span class="mbs-st-tag ' +
              (post.status === 'Published' ? 'is-pub' : 'is-sch') +
              '">' +
              post.status +
              '</span></div>';
            card.onclick = () => {
              s.plannerSelected = post.id;
              renderView();
            };
            list.append(card);
          });
        }
      });

      const picked = s.posts.find((p) => p.id === s.plannerSelected) || s.posts[0];
      if (picked) {
        const bar = box(main, 'mbs-card mbs-plan-detail');
        bar.innerHTML =
          '<div class="mbs-pd-info"><b>' +
          picked.title +
          '</b><span>' +
          picked.dayLbl +
          ' · ' +
          picked.time +
          ' · ' +
          picked.platforms.join(' + ') +
          (picked.reach ? ' · Reach ' + fmtInt(picked.reach) + ' (' + picked.eng + '% eng.)' : ' · Ready to publish') +
          '</span></div>';
        const actions = box(bar, 'mbs-pd-acts');
        const shiftBtn = el('button', 'mbs-chip', 'Move +1 day');
        shiftBtn.type = 'button';
        shiftBtn.onclick = () => {
          picked.day = (picked.day + 1) % 7;
          picked.dayLbl = days[picked.day];
          renderView();
        };
        const editBtn = el('button', 'mbs-chip is-on', 'Load in Composer');
        editBtn.type = 'button';
        editBtn.onclick = () => {
          s.tone = picked.tone;
          s.caption = picked.title + ' - fresh from the Studio Clay kiln. #ceramics #studioclay';
          s.view = 'composer';
          renderNav();
          renderView();
        };
        actions.append(shiftBtn, editBtn);
      }
    }

    function renderInbox() {
      const split = box(main, 'mbs-inbox-grid');

      // Thread List
      const listCard = box(split, 'mbs-card mbs-thr-list');
      const lHead = box(listCard, 'mbs-thr-head');
      const fSeg = box(lHead, 'mbs-seg');
      for (const f of ['All', 'IG', 'FB']) {
        const b = el('button', 'mbs-seg-btn' + (s.inboxFilter === f ? ' is-on' : ''), f === 'All' ? 'All' : f === 'IG' ? 'IG DM' : 'Messenger');
        b.type = 'button';
        b.onclick = () => {
          s.inboxFilter = f;
          renderView();
        };
        fSeg.append(b);
      }

      const shown = s.threads.filter((t) => s.inboxFilter === 'All' || t.channel === s.inboxFilter);
      const tItems = box(listCard, 'mbs-thr-items');
      shown.forEach((t) => {
        const last = t.messages[t.messages.length - 1];
        const b = el('button', 'mbs-thr-row' + (s.activeThread === t.id ? ' is-on' : '') + (t.unread ? ' is-unread' : ''));
        b.type = 'button';
        b.innerHTML =
          '<div class="mbs-thr-top"><b>' +
          t.name +
          '</b><span class="mbs-plat ' +
          (t.channel === 'IG' ? 'is-ig' : 'is-fb') +
          '">' +
          t.channel +
          '</span><small>' +
          t.time +
          '</small></div>' +
          '<p>' +
          last.text +
          '</p>';
        b.onclick = () => {
          s.activeThread = t.id;
          t.unread = false;
          syncUnread();
          renderView();
        };
        tItems.append(b);
      });

      // Active Conversation Pane
      const active = shown.find((t) => t.id === s.activeThread) || shown[0];
      const chatCard = box(split, 'mbs-card mbs-chat');
      if (!active) {
        chatCard.append(el('div', 'mbs-empty', 'No messages in this inbox filter.'));
        return;
      }
      if (active.unread) {
        active.unread = false;
        syncUnread();
      }
      const cHead = box(chatCard, 'mbs-chat-head');
      cHead.innerHTML =
        '<div><b>' +
        active.name +
        '</b><span>' +
        active.handle +
        '</span></div><span class="mbs-plat ' +
        (active.channel === 'IG' ? 'is-ig' : 'is-fb') +
        '">' +
        (active.channel === 'IG' ? 'Instagram DM' : 'Messenger') +
        '</span>';

      const msgs = box(chatCard, 'mbs-chat-msgs');
      active.messages.forEach((m) => {
        const bub = box(msgs, 'mbs-bubble ' + (m.from === 'me' ? 'is-me' : 'is-them'));
        bub.innerHTML = '<span>' + m.text.replace(/</g, '&lt;') + '</span><small>' + m.time + '</small>';
      });

      const qrRow = box(chatCard, 'mbs-qr-row');
      for (const reply of ['Ships in 2 business days!', 'Saturday pickup 11am-5pm', 'Sent you the order link']) {
        const qb = el('button', 'mbs-chip', reply);
        qb.type = 'button';
        qb.onclick = () => sendReply(reply);
        qrRow.append(qb);
      }

      const sendForm = el('form', 'mbs-chat-form');
      const replyInp = el('input', 'mbs-input');
      replyInp.type = 'text';
      replyInp.placeholder = 'Reply to ' + active.name + '…';
      replyInp.setAttribute('aria-label', 'Reply message');
      const sendBtn = el('button', 'mbs-primary-btn', 'Send');
      sendBtn.type = 'submit';
      sendForm.append(replyInp, sendBtn);

      function sendReply(txt) {
        const clean = txt.trim();
        if (!clean) return;
        active.messages.push({ from: 'me', text: clean, time: 'Just now' });
        active.time = 'now';
        active.unread = false;
        renderView();
      }
      sendForm.onsubmit = (e) => {
        e.preventDefault();
        sendReply(replyInp.value);
      };
      chatCard.append(sendForm);
      requestAnimationFrame(() => {
        msgs.scrollTop = msgs.scrollHeight;
      });
    }

    function paintReachChart(canvas, labels, igArr, fbArr, readoutEl) {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(260, Math.round(rect.width || 600));
      const cssH = Math.max(96, Math.round(rect.height || 132));
      const w = Math.round(cssW * dpr);
      const h = Math.round(cssH * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const c = canvas.getContext('2d');
      c.save();
      c.scale(dpr, dpr);
      c.clearRect(0, 0, cssW, cssH);

      const light = isLight();
      const padL = 40;
      const padR = 14;
      const padT = 10;
      const padB = 22;
      const plotW = cssW - padL - padR;
      const plotH = cssH - padT - padB;
      const showIG = s.insChannel !== 'Facebook';
      const showFB = s.insChannel !== 'Instagram';
      const allV = [];
      if (showIG) allV.push(...igArr);
      if (showFB) allV.push(...fbArr);
      const maxV = Math.max(...allV, 100) * 1.15;
      const step = labels.length > 1 ? plotW / (labels.length - 1) : 0;
      const xOf = (i) => padL + i * step;
      const yOf = (v) => padT + plotH - (v / maxV) * plotH;

      const igCol = light ? '#d62976' : '#f472b6';
      const fbCol = light ? '#0866ff' : '#60a5fa';
      const gridCol = light ? 'rgba(60,64,67,0.12)' : 'rgba(232,234,237,0.10)';
      const axisCol = light ? '#5f6368' : '#9aa0a6';

      c.font = '500 10px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
      c.textBaseline = 'middle';
      c.textAlign = 'right';
      for (let g = 0; g <= 3; g++) {
        const ratio = g / 3;
        const y = Math.round(padT + ratio * plotH) + 0.5;
        c.strokeStyle = gridCol;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(padL, y);
        c.lineTo(cssW - padR, y);
        c.stroke();
        c.fillStyle = axisCol;
        c.fillText(fmtShort(maxV * (1 - ratio)), padL - 6, y);
      }

      c.textBaseline = 'top';
      c.fillStyle = axisCol;
      const ticks = [0, Math.floor((labels.length - 1) / 2), labels.length - 1];
      ticks.forEach((ti, idx) => {
        c.textAlign = idx === 0 ? 'left' : idx === 2 ? 'right' : 'center';
        c.fillText(labels[ti], xOf(ti), padT + plotH + 6);
      });

      const drawSeries = (arr, col, fillAlpha) => {
        c.beginPath();
        arr.forEach((v, i) => (i === 0 ? c.moveTo(xOf(i), yOf(v)) : c.lineTo(xOf(i), yOf(v))));
        c.lineTo(xOf(arr.length - 1), padT + plotH);
        c.lineTo(xOf(0), padT + plotH);
        c.closePath();
        const grad = c.createLinearGradient(0, padT, 0, padT + plotH);
        grad.addColorStop(0, col + fillAlpha);
        grad.addColorStop(1, col + '02');
        c.fillStyle = grad;
        c.fill();

        c.beginPath();
        arr.forEach((v, i) => (i === 0 ? c.moveTo(xOf(i), yOf(v)) : c.lineTo(xOf(i), yOf(v))));
        c.strokeStyle = col;
        c.lineWidth = 2.2;
        c.lineJoin = 'round';
        c.lineCap = 'round';
        c.stroke();
      };

      if (showFB) drawSeries(fbArr, fbCol, light ? '22' : '28');
      if (showIG) drawSeries(igArr, igCol, light ? '24' : '2c');

      const hi = s.insHover >= 0 && s.insHover < labels.length ? s.insHover : labels.length - 1;
      const hx = xOf(hi);
      c.strokeStyle = light ? 'rgba(60,64,67,0.22)' : 'rgba(232,234,237,0.22)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(Math.round(hx) + 0.5, padT);
      c.lineTo(Math.round(hx) + 0.5, padT + plotH);
      c.stroke();

      const dot = (y, col) => {
        c.beginPath();
        c.arc(hx, y, 4.2, 0, tau);
        c.fillStyle = col;
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = light ? '#ffffff' : '#1e2128';
        c.stroke();
      };
      if (showFB) dot(yOf(fbArr[hi]), fbCol);
      if (showIG) dot(yOf(igArr[hi]), igCol);
      c.restore();

      if (readoutEl) {
        const tot = (showIG ? igArr[hi] : 0) + (showFB ? fbArr[hi] : 0);
        readoutEl.innerHTML =
          '<span class="mbs-rd-date">' +
          labels[hi] +
          '</span><strong>' +
          fmtInt(tot) +
          ' reach</strong>' +
          (showIG ? '<span class="mbs-rd-item"><i style="background:' + igCol + '"></i>IG ' + fmtInt(igArr[hi]) + '</span>' : '') +
          (showFB ? '<span class="mbs-rd-item"><i style="background:' + fbCol + '"></i>FB ' + fmtInt(fbArr[hi]) + '</span>' : '');
      }
    }

    function renderInsights() {
      const n = s.insDays;
      const labels = dates14.slice(-n);
      const igArr = igReach14.slice(-n);
      const fbArr = fbReach14.slice(-n);
      const extraPub = Math.max(0, s.posts.filter((p) => p.status === 'Published').length - 2) * 420;
      const igSum = igArr.reduce((a, b) => a + b, 0) + (s.insChannel !== 'Facebook' ? extraPub : 0);
      const fbSum = fbArr.reduce((a, b) => a + b, 0) + (s.insChannel !== 'Instagram' ? Math.round(extraPub * 0.5) : 0);
      const reach = (s.insChannel !== 'Facebook' ? igSum : 0) + (s.insChannel !== 'Instagram' ? fbSum : 0);
      const interactions = Math.round(reach * 0.074);
      const clicks = Math.round(reach * 0.029);
      const follows = Math.round(reach * 0.011);

      const topBar = box(main, 'mbs-card mbs-ins-bar');
      topBar.append(el('b', '', 'Cross-platform insights'));
      const ctrl = box(topBar, 'mbs-ins-ctrls');
      const chSeg = box(ctrl, 'mbs-seg');
      for (const ch of ['All', 'Instagram', 'Facebook']) {
        const b = el('button', 'mbs-seg-btn' + (s.insChannel === ch ? ' is-on' : ''), ch);
        b.type = 'button';
        b.onclick = () => {
          s.insChannel = ch;
          renderView();
        };
        chSeg.append(b);
      }
      const dSeg = box(ctrl, 'mbs-seg');
      for (const d of [7, 14]) {
        const b = el('button', 'mbs-seg-btn' + (s.insDays === d ? ' is-on' : ''), d + 'd');
        b.type = 'button';
        b.onclick = () => {
          s.insDays = d;
          s.insHover = -1;
          renderView();
        };
        dSeg.append(b);
      }

      const kpis = box(main, 'mbs-stat-strip');
      for (const [lbl, val, delta] of [
        ['Accounts reached', fmtShort(reach), '+21.4%'],
        ['Interactions', fmtInt(interactions), '+14.8%'],
        ['Link clicks', fmtInt(clicks), '+18.2%'],
        ['New followers', '+' + fmtInt(follows), '+9.6%']
      ]) {
        const c = box(kpis, 'mbs-card mbs-stat');
        c.innerHTML = '<span>' + lbl + '</span><strong>' + val + '</strong><small class="is-up">' + delta + '</small>';
      }

      const chartCard = box(main, 'mbs-card mbs-chart-card');
      const readBar = box(chartCard, 'mbs-readout');
      const chartWrap = box(chartCard, 'mbs-chart-wrap');
      const cv = el('canvas', 'mbs-chart-cv');
      chartWrap.append(cv);
      const paint = () => paintReachChart(cv, labels, igArr, fbArr, readBar);
      repaintInsights = paint;

      cv.onpointermove = (e) => {
        const rect = cv.getBoundingClientRect();
        const plotW = Math.max(1, rect.width - 54);
        const idx = Math.round(clamp((e.clientX - rect.left - 40) / plotW, 0, labels.length - 1));
        if (idx !== s.insHover) {
          s.insHover = idx;
          paint();
        }
      };
      cv.onpointerleave = () => {
        if (s.insHover !== -1) {
          s.insHover = -1;
          paint();
        }
      };

      requestAnimationFrame(paint);
    }

    function renderView() {
      repaintInsights = noop;
      main.replaceChildren();
      main.scrollTop = 0;
      if (s.view === 'composer') renderComposer();
      else if (s.view === 'planner') renderPlanner();
      else if (s.view === 'inbox') renderInbox();
      else renderInsights();
    }

    const themeObs = new MutationObserver(() => {
      if (s.view === 'insights') repaintInsights();
    });
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    let lastBig = panel.classList.contains('big');
    const resizeObs = new ResizeObserver(() => {
      const nowBig = panel.classList.contains('big');
      if (nowBig !== lastBig) {
        lastBig = nowBig;
        requestAnimationFrame(() => repaintInsights());
      }
    });
    resizeObs.observe(panel);

    setEsc(() => {
      if (s.view !== 'composer') {
        s.view = 'composer';
        renderNav();
        renderView();
        return true;
      }
      return false;
    });

    setCleanup(() => {
      clearTimeout(toastTimer);
      themeObs.disconnect();
      resizeObs.disconnect();
    });

    renderNav();
    renderView();
  }
  function notion(winCtx) {
    const { viewer, controls, title, setEsc } = winCtx;
    const ntIco = (d) =>
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
      d +
      '"/></svg>';
    const ntMarkSvg =
      '<svg class="nt-mark" viewBox="0 0 24 24" aria-hidden="true">' +
      '<rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="none" stroke="currentColor" stroke-width="1.75"/>' +
      '<path d="M8.5 16.5v-9l7 9v-9" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>';

    const coverThemes = ['Kyoto', 'Ocean', 'Matcha', 'Dusk'];
    function paintCover(theme) {
      const cacheKey = 'notion-cover-' + theme;
      if (cache.has(cacheKey)) return cache.get(cacheKey);
      const cv = surface(960, 190);
      const c = cv.getContext('2d');
      if (theme === 'Kyoto') {
        paintRect(c, 0, 0, 960, 190, gradient(c, 0, 0, 0, 190, '#ffcbbe', '#f4dec3'));
        disk(c, 635, 76, 56, '#da5135');
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          c.moveTo(0, 196);
          for (let x = 0; x <= 960; x += 6)
            c.lineTo(x, 86 + 30 * i + 26 * sin(x * 0.009 + i * 3) + 7 * cos(x * 0.025 + i));
          c.lineTo(960, 196);
          c.fillStyle = ['#d89889', '#a76769', '#6c424f', '#352b42'][i];
          c.fill();
        }
      } else if (theme === 'Ocean') {
        paintRect(c, 0, 0, 960, 190, gradient(c, 0, 0, 960, 190, '#0f2942', '#26619c', '#8fd3e8'));
        disk(c, 740, 62, 48, 'rgba(255,255,255,0.22)');
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.moveTo(0, 196);
          for (let x = 0; x <= 960; x += 8)
            c.lineTo(x, 108 + i * 24 + 16 * sin(x * 0.011 + i * 2.1));
          c.lineTo(960, 196);
          c.fillStyle = ['rgba(255,255,255,0.16)', 'rgba(14,42,71,0.34)', 'rgba(10,27,48,0.62)'][i];
          c.fill();
        }
      } else if (theme === 'Matcha') {
        paintRect(c, 0, 0, 960, 190, gradient(c, 0, 0, 960, 190, '#dfe7d5', '#c3d3b4', '#8ea67c'));
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          c.moveTo(0, 196);
          for (let x = 0; x <= 960; x += 8)
            c.lineTo(x, 96 + i * 25 + 18 * cos(x * 0.008 + i * 1.9));
          c.lineTo(960, 196);
          c.fillStyle = ['#b1c3a1', '#8ba379', '#617a52', '#3a4e32'][i];
          c.fill();
        }
      } else {
        paintRect(c, 0, 0, 960, 190, gradient(c, 0, 0, 960, 190, '#1e1b4b', '#4c1d95', '#db2777'));
        disk(c, 260, 68, 52, 'rgba(253,224,71,0.28)');
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.moveTo(0, 196);
          for (let x = 0; x <= 960; x += 8)
            c.lineTo(x, 102 + i * 26 + 22 * sin(x * 0.01 + i * 2.4));
          c.lineTo(960, 196);
          c.fillStyle = ['rgba(124,58,237,0.45)', 'rgba(49,46,129,0.68)', 'rgba(23,21,54,0.88)'][i];
          c.fill();
        }
      }
      const dataUrl = cv.toDataURL('image/png');
      cache.set(cacheKey, dataUrl);
      return dataUrl;
    }

    function makeDefaultState() {
      return {
        activeId: 'kyoto',
        query: '',
        sidebarOpen: true,
        font: 'sans',
        showCover: true,
        dbFilter: 'All',
        pages: [
          {
            id: 'kyoto',
            title: 'Kyoto in spring',
            badge: '01',
            fav: true,
            cover: 'Kyoto',
            kind: 'doc',
            props: [
              ['Season', 'Late March · Sakura'],
              ['Focus', 'Architecture, ceramics & film']
            ],
            blocks: [
              { id: 'b1', type: 'callout', text: 'Book morning Shinkansen seat E (right side) for clear Mt. Fuji views.' },
              { id: 'b2', type: 'todo', text: 'Reserve JR Shinkansen green car tickets', done: true },
              { id: 'b3', type: 'todo', text: 'Walk the Philosopher’s Path at sunrise', done: false },
              { id: 'b4', type: 'todo', text: 'Book a wheel-throwing ceramics session in Higashiyama', done: false },
              { id: 'b5', type: 'toggle', text: 'Film & lens notes', open: false, detail: 'Pack 35mm f/2 + 4 rolls of Portra 400 and 2 rolls of Cinestill 800T for Gion evenings.' }
            ]
          },
          {
            id: 'roadmap',
            title: 'Project Roadmap',
            badge: 'DB',
            fav: true,
            cover: 'Ocean',
            kind: 'db',
            props: [
              ['Quarter', 'Q1 Studio Sprint'],
              ['Owner', 'Shafayat Uddin']
            ],
            rows: [
              { id: 'r1', name: 'Interactive macOS Desktop', tag: 'Portfolio', priority: 'High', status: 'Done' },
              { id: 'r2', name: 'Google Analytics & Ads Apps', tag: 'Apps', priority: 'High', status: 'Done' },
              { id: 'r3', name: 'Meta Suite & Notion Workspaces', tag: 'Apps', priority: 'High', status: 'In progress' },
              { id: 'r4', name: 'Pera Storefront Motion Reel', tag: 'Brand', priority: 'Medium', status: 'In progress' },
              { id: 'r5', name: 'Case Study Typography Polish', tag: 'Design', priority: 'Low', status: 'Not started' }
            ]
          },
          {
            id: 'design-sys',
            title: 'Design System Notes',
            badge: 'DS',
            fav: false,
            cover: 'Dusk',
            kind: 'doc',
            props: [
              ['Platform', 'Web & macOS UI'],
              ['Updated', 'Today']
            ],
            blocks: [
              { id: 'd1', type: 'callout', text: 'Keep every surface layered with crisp 1px hairlines, restrained radius (10-12px), and zero layout-thrashing animations.' },
              { id: 'd2', type: 'toggle', text: 'Motion & spring curves', open: true, detail: 'Use GPU-only translate3d/scale3d transitions with cubic-bezier(.16, 1, .3, 1) for entry and (.4, 0, .2, 1) for dock minimize.' },
              { id: 'd3', type: 'toggle', text: 'Light & dark surface tokens', open: false, detail: 'Prefer CSS light-dark() tokens so every card, hairline, and canvas adapts cleanly on theme toggle.' },
              { id: 'd4', type: 'note', text: 'Always verify windowed and full-screen desktop states before shipping.' }
            ]
          },
          {
            id: 'packing',
            title: 'Packing list',
            badge: 'PL',
            fav: false,
            cover: 'Matcha',
            kind: 'doc',
            props: [
              ['Bag', '35L Carry-on'],
              ['Weather', '12°C - 19°C']
            ],
            blocks: [
              { id: 'p1', type: 'todo', text: 'Mirrorless camera + 35mm prime', done: true },
              { id: 'p2', type: 'todo', text: '4× 35mm film rolls & light meter', done: true },
              { id: 'p3', type: 'todo', text: 'Packable matte rain shell', done: false },
              { id: 'p4', type: 'todo', text: 'MacBook Air + GaN travel charger', done: false }
            ]
          }
        ]
      };
    }

    const s =
      sessions.notion && Array.isArray(sessions.notion.pages)
        ? sessions.notion
        : (sessions.notion = makeDefaultState());

    const activePage = () => s.pages.find((p) => p.id === s.activeId) || s.pages[0];

    // Header chrome
    const titleWrap = el('span', 'nt-title-wrap');
    titleWrap.innerHTML = ntMarkSvg + '<span class="nt-bc-root">Shafaex</span><span class="nt-bc-sep">/</span>';
    const titlePageEl = el('span', 'nt-bc-page', activePage().title);
    titleWrap.append(titlePageEl);
    title.replaceChildren(titleWrap);

    const sideBtn = el('button', 'ctl nt-head-btn', '');
    sideBtn.type = 'button';
    sideBtn.title = 'Toggle sidebar';
    sideBtn.setAttribute('aria-label', 'Toggle sidebar');
    sideBtn.innerHTML = ntIco('M3 4h18v16H3zM9 4v16');
    sideBtn.onclick = () => {
      s.sidebarOpen = !s.sidebarOpen;
      syncChrome();
    };

    const favBtn = el('button', 'ctl nt-head-btn nt-fav-btn', '★');
    favBtn.type = 'button';
    favBtn.title = 'Toggle favorite';
    favBtn.onclick = () => {
      const p = activePage();
      p.fav = !p.fav;
      syncChrome();
      renderSidebar();
    };

    const fontOrder = ['sans', 'serif', 'mono'];
    const fontLabels = { sans: 'Sans', serif: 'Serif', mono: 'Mono' };
    const fontBtn = el('button', 'ctl nt-head-btn', 'Aa · Sans');
    fontBtn.type = 'button';
    fontBtn.title = 'Switch page typography';
    fontBtn.onclick = () => {
      s.font = fontOrder[(fontOrder.indexOf(s.font) + 1) % fontOrder.length];
      syncChrome();
    };

    const covBtn = el('button', 'ctl nt-head-btn', 'Cover');
    covBtn.type = 'button';
    covBtn.title = 'Toggle page cover';
    covBtn.onclick = () => {
      s.showCover = !s.showCover;
      syncChrome();
      renderPage();
    };

    const resetBtn = el('button', 'ctl nt-head-btn', 'Reset');
    resetBtn.type = 'button';
    resetBtn.title = 'Reset Notion workspace';
    resetBtn.onclick = () => {
      Object.assign(s, makeDefaultState());
      syncChrome();
      renderSidebar();
      renderPage();
    };

    controls.append(sideBtn, favBtn, fontBtn, covBtn, resetBtn);

    // Workspace shell: sidebar + document canvas
    const app = box(viewer, 'nt-app');
    const side = box(app, 'nt-side');
    const sideTop = box(side, 'nt-side-top');
    const search = el('input', 'nt-search');
    search.type = 'search';
    search.placeholder = 'Search pages…';
    search.setAttribute('aria-label', 'Search pages');
    search.value = s.query;
    search.oninput = () => {
      s.query = search.value;
      renderSidebar();
    };
    sideTop.append(search);

    const sideScroll = box(side, 'nt-side-list');
    const newPageBtn = el('button', 'nt-new-btn', '+ New page');
    newPageBtn.type = 'button';
    newPageBtn.onclick = () => {
      const id = 'pg-' + Date.now();
      s.pages.push({
        id,
        title: 'Untitled note',
        badge: 'NP',
        fav: false,
        cover: coverThemes[s.pages.length % coverThemes.length],
        kind: 'doc',
        props: [['Created', 'Just now']],
        blocks: [
          { id: 'b-' + Date.now(), type: 'todo', text: 'Draft first outline', done: false },
          { id: 'n-' + Date.now(), type: 'note', text: 'Click any block below to edit or add more.' }
        ]
      });
      s.activeId = id;
      s.query = '';
      search.value = '';
      syncChrome();
      renderSidebar();
      renderPage();
      const tInp = main.querySelector('.nt-page-title');
      if (tInp) {
        tInp.focus();
        tInp.select();
      }
    };
    side.append(newPageBtn);

    const main = box(app, 'nt-main');

    function syncChrome() {
      const p = activePage();
      titlePageEl.textContent = p.title || 'Untitled';
      app.dataset.font = s.font;
      side.hidden = !s.sidebarOpen;
      press(sideBtn, s.sidebarOpen);
      favBtn.classList.toggle('is-fav', !!p.fav);
      press(favBtn, !!p.fav);
      fontBtn.textContent = 'Aa · ' + fontLabels[s.font];
      press(covBtn, s.showCover);
    }

    function renderSidebar() {
      sideScroll.replaceChildren();
      const q = s.query.trim().toLowerCase();
      const filtered = s.pages.filter((p) => !q || p.title.toLowerCase().includes(q));
      const favs = filtered.filter((p) => p.fav);

      const addSection = (label, list) => {
        if (!list.length) return;
        sideScroll.append(el('div', 'nt-side-sec', label));
        list.forEach((p) => {
          const b = el('button', 'nt-page-btn' + (p.id === s.activeId ? ' is-on' : ''));
          b.type = 'button';
          b.innerHTML =
            '<span class="nt-pg-badge">' +
            p.badge +
            '</span><span class="nt-pg-name">' +
            (p.title || 'Untitled').replace(/</g, '&lt;') +
            '</span>';
          b.onclick = () => {
            s.activeId = p.id;
            syncChrome();
            renderSidebar();
            renderPage();
          };
          sideScroll.append(b);
        });
      };

      addSection('Favorites', favs);
      addSection('Private', filtered);
      if (!filtered.length) sideScroll.append(el('div', 'nt-side-empty', 'No matching pages'));
    }

    function renderPage() {
      main.replaceChildren();
      main.scrollTop = 0;
      const p = activePage();

      if (s.showCover) {
        const cov = box(main, 'nt-cover');
        cov.style.backgroundImage = 'url("' + paintCover(p.cover) + '")';
        const covBtnIn = el('button', 'nt-cov-swap', 'Change cover (' + p.cover + ')');
        covBtnIn.type = 'button';
        covBtnIn.onclick = () => {
          p.cover = coverThemes[(coverThemes.indexOf(p.cover) + 1) % coverThemes.length];
          cov.style.backgroundImage = 'url("' + paintCover(p.cover) + '")';
          covBtnIn.textContent = 'Change cover (' + p.cover + ')';
        };
        cov.append(covBtnIn);
      }

      const sheet = box(main, 'nt-sheet');

      // Editable Page Title
      const titleRow = box(sheet, 'nt-h1-row');
      titleRow.append(el('span', 'nt-h1-badge', p.badge));
      const titleInp = el('input', 'nt-page-title');
      titleInp.type = 'text';
      titleInp.value = p.title;
      titleInp.placeholder = 'Untitled';
      titleInp.setAttribute('aria-label', 'Page title');
      titleInp.oninput = () => {
        p.title = titleInp.value;
        titlePageEl.textContent = p.title || 'Untitled';
        renderSidebar();
      };
      titleRow.append(titleInp);

      // Compact Page Properties Grid
      if (p.props?.length) {
        const pGrid = box(sheet, 'nt-props');
        p.props.forEach(([k, v]) => {
          const row = box(pGrid, 'nt-prop-row');
          row.append(el('span', 'nt-prop-k', k), el('span', 'nt-prop-v', v));
        });
      }

      // Database Page vs Document Blocks Page
      if (p.kind === 'db') {
        renderDatabase(sheet, p);
      } else {
        renderDocBlocks(sheet, p);
      }
    }

    function renderDatabase(sheet, p) {
      const statuses = ['Not started', 'In progress', 'Done'];
      const stClass = { 'Not started': 'is-todo', 'In progress': 'is-prog', Done: 'is-done' };
      const priClass = { High: 'is-hi', Medium: 'is-mid', Low: 'is-lo' };

      const bar = box(sheet, 'nt-db-bar');
      const chips = box(bar, 'nt-chip-row');
      for (const f of ['All', ...statuses]) {
        const b = el('button', 'nt-chip' + (s.dbFilter === f ? ' is-on' : ''), f);
        b.type = 'button';
        b.onclick = () => {
          s.dbFilter = f;
          renderPage();
        };
        chips.append(b);
      }
      const doneN = p.rows.filter((r) => r.status === 'Done').length;
      bar.append(el('span', 'nt-prog-lbl', doneN + '/' + p.rows.length + ' completed'));

      const tblWrap = box(sheet, 'nt-tbl-wrap');
      const table = el('table', 'nt-table');
      table.innerHTML = '<thead><tr><th>Task</th><th>Area</th><th>Priority</th><th>Status</th></tr></thead>';
      const tbody = el('tbody');
      const shown = p.rows.filter((r) => s.dbFilter === 'All' || r.status === s.dbFilter);
      shown.forEach((row) => {
        const tr = el('tr');
        const tdName = el('td', 'nt-td-name', row.name);
        const tdTag = el('td');
        tdTag.append(el('span', 'nt-tag', row.tag));
        const tdPri = el('td');
        tdPri.append(el('span', 'nt-pri ' + priClass[row.priority], row.priority));
        const tdSt = el('td');
        const stBtn = el('button', 'nt-st-btn ' + stClass[row.status], row.status);
        stBtn.type = 'button';
        stBtn.title = 'Click to cycle status';
        stBtn.onclick = () => {
          row.status = statuses[(statuses.indexOf(row.status) + 1) % statuses.length];
          renderPage();
        };
        tdSt.append(stBtn);
        tr.append(tdName, tdTag, tdPri, tdSt);
        tbody.append(tr);
      });
      table.append(tbody);
      tblWrap.append(table);

      const addForm = el('form', 'nt-db-add');
      const inp = el('input', 'nt-inline-inp');
      inp.type = 'text';
      inp.placeholder = '+ Add a task to Project Roadmap…';
      inp.setAttribute('aria-label', 'New roadmap task');
      const addBtn = el('button', 'nt-add-btn', 'Add');
      addBtn.type = 'submit';
      addForm.append(inp, addBtn);
      addForm.onsubmit = (e) => {
        e.preventDefault();
        const txt = inp.value.trim();
        if (!txt) return;
        p.rows.push({ id: 'r' + Date.now(), name: txt, tag: 'Studio', priority: 'Medium', status: 'Not started' });
        s.dbFilter = 'All';
        renderPage();
      };
      sheet.append(addForm);
    }

    function renderDocBlocks(sheet, p) {
      const todos = p.blocks.filter((b) => b.type === 'todo');
      if (todos.length) {
        const done = todos.filter((b) => b.done).length;
        const pct = Math.round((done / todos.length) * 100);
        const prog = box(sheet, 'nt-prog');
        prog.innerHTML =
          '<div class="nt-prog-track"><i style="width:' +
          pct +
          '%"></i></div><span>' +
          done +
          '/' +
          todos.length +
          ' done (' +
          pct +
          '%)</span>';
      }

      const list = box(sheet, 'nt-blocks');
      p.blocks.forEach((blk, idx) => {
        if (blk.type === 'callout') {
          const c = box(list, 'nt-callout');
          c.append(el('span', 'nt-co-dot', 'i'));
          const inp = el('input', 'nt-blk-inp');
          inp.type = 'text';
          inp.value = blk.text;
          inp.setAttribute('aria-label', 'Callout text');
          inp.oninput = () => (blk.text = inp.value);
          c.append(inp);
        } else if (blk.type === 'toggle') {
          const wrap = box(list, 'nt-toggle' + (blk.open ? ' is-open' : ''));
          const head = el('button', 'nt-tog-head');
          head.type = 'button';
          head.innerHTML = '<i class="nt-tri">▸</i><span>' + blk.text.replace(/</g, '&lt;') + '</span>';
          head.onclick = () => {
            blk.open = !blk.open;
            renderPage();
          };
          wrap.append(head);
          if (blk.open) {
            const det = el('textarea', 'nt-tog-body');
            det.rows = 2;
            det.value = blk.detail || '';
            det.setAttribute('aria-label', blk.text + ' details');
            det.oninput = () => (blk.detail = det.value);
            wrap.append(det);
          }
        } else if (blk.type === 'todo') {
          const row = box(list, 'nt-todo' + (blk.done ? ' is-done' : ''));
          const cb = el('input', 'nt-chk');
          cb.type = 'checkbox';
          cb.checked = !!blk.done;
          cb.setAttribute('aria-label', 'Toggle ' + (blk.text || 'item'));
          cb.onchange = () => {
            blk.done = cb.checked;
            renderPage();
          };
          const inp = el('input', 'nt-blk-inp');
          inp.type = 'text';
          inp.value = blk.text;
          inp.placeholder = 'To-do item…';
          inp.setAttribute('aria-label', 'To-do text');
          inp.oninput = () => (blk.text = inp.value);
          const del = el('button', 'nt-del-btn', '×');
          del.type = 'button';
          del.title = 'Remove block';
          del.onclick = () => {
            p.blocks.splice(idx, 1);
            renderPage();
          };
          row.append(cb, inp, del);
        } else {
          const row = box(list, 'nt-note-row');
          const inp = el('input', 'nt-blk-inp');
          inp.type = 'text';
          inp.value = blk.text;
          inp.placeholder = 'Write a note…';
          inp.setAttribute('aria-label', 'Note text');
          inp.oninput = () => (blk.text = inp.value);
          const del = el('button', 'nt-del-btn', '×');
          del.type = 'button';
          del.title = 'Remove block';
          del.onclick = () => {
            p.blocks.splice(idx, 1);
            renderPage();
          };
          row.append(inp, del);
        }
      });

      const addBar = box(sheet, 'nt-add-bar');
      for (const [type, lbl] of [
        ['todo', '+ To-do'],
        ['note', '+ Note'],
        ['callout', '+ Callout'],
        ['toggle', '+ Toggle']
      ]) {
        const b = el('button', 'nt-chip', lbl);
        b.type = 'button';
        b.onclick = () => {
          const nb =
            type === 'todo'
              ? { id: 'b' + Date.now(), type: 'todo', text: '', done: false }
              : type === 'callout'
                ? { id: 'b' + Date.now(), type: 'callout', text: 'Key note or reminder…' }
                : type === 'toggle'
                  ? { id: 'b' + Date.now(), type: 'toggle', text: 'New toggle section', open: true, detail: 'Add nested details here…' }
                  : { id: 'b' + Date.now(), type: 'note', text: '' };
          p.blocks.push(nb);
          renderPage();
          const inputs = main.querySelectorAll('.nt-blocks input[type="text"], .nt-blocks textarea');
          const last = inputs[inputs.length - 1];
          if (last) last.focus();
        };
        addBar.append(b);
      }
    }

    setEsc(() => {
      if (s.query) {
        s.query = '';
        search.value = '';
        renderSidebar();
        return true;
      }
      return false;
    });

    syncChrome();
    renderSidebar();
    renderPage();
  }
  function spotify(winCtx) {
    const { panel, viewer, controls, title, setCleanup, setEsc } = winCtx;
    const spIco = (d) =>
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
      d +
      '"/></svg>';
    const spMarkSvg =
      '<svg class="sp-mark" viewBox="0 0 24 24" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="10.5" fill="#1ed760"/>' +
      '<path d="M7.2 9.8c3.2-1 6.9-.8 9.8.6M7.9 12.8c2.6-.7 5.5-.5 7.9.5M8.6 15.6c2-.5 4.2-.3 6 .4" fill="none" stroke="#0d120e" stroke-width="1.8" stroke-linecap="round"/>' +
      '</svg>';

    const tracks = [
      {
        id: 't1',
        playlist: 'field',
        name: 'Slow tide',
        artist: 'Coxs Bazar Coast',
        mood: 'Ocean waves',
        duration: 60,
        synth: 'noise',
        freq: 520,
        rate: 0.72,
        amp: 0.08,
        colors: ['#feac74', '#632454', '#3c143438'],
        tint: '#8b3a5e',
        rain: false,
        trees: false
      },
      {
        id: 't2',
        playlist: 'field',
        name: 'Pine forest',
        artist: 'Sylhet Ridge',
        mood: 'Wind canopy',
        duration: 60,
        synth: 'noise',
        freq: 1350,
        rate: 1.25,
        amp: 0.042,
        colors: ['#dfe895', '#007577', '#002c263d'],
        tint: '#146d68',
        rain: false,
        trees: true
      },
      {
        id: 't3',
        playlist: 'field',
        name: 'Window rain',
        artist: 'Dhaka Monsoon',
        mood: 'Soft rain',
        duration: 60,
        synth: 'noise',
        freq: 4800,
        rate: 0.4,
        amp: 0.026,
        colors: ['#7475f2', '#201542', '#0b103142'],
        tint: '#4845a8',
        rain: true,
        trees: false
      },
      {
        id: 't4',
        playlist: 'field',
        name: 'Warm hearth',
        artist: 'Kyoto Studio',
        mood: 'Low rumble',
        duration: 60,
        synth: 'noise',
        freq: 360,
        rate: 1.9,
        amp: 0.095,
        colors: ['#f6b365', '#7c2d12', '#3a140844'],
        tint: '#9c4221',
        rain: false,
        trees: false
      },
      {
        id: 't5',
        playlist: 'focus',
        name: 'Midnight Lo-Fi',
        artist: 'Shafaex Tape',
        mood: 'Warm Cmaj7',
        duration: 60,
        synth: 'pad',
        notes: [261.63, 329.63, 392.0, 493.88],
        freq: 820,
        amp: 0.045,
        colors: ['#38bdf8', '#1e1b4b', '#0f172a45'],
        tint: '#29578c',
        rain: false,
        trees: false
      },
      {
        id: 't6',
        playlist: 'focus',
        name: 'Amber Drift',
        artist: 'Shafaex Tape',
        mood: 'Soft Fmaj7',
        duration: 60,
        synth: 'pad',
        notes: [174.61, 220.0, 261.63, 329.63],
        freq: 760,
        amp: 0.048,
        colors: ['#fbbf24', '#581c87', '#2e106544'],
        tint: '#7b3e82',
        rain: false,
        trees: false
      },
      {
        id: 't7',
        playlist: 'focus',
        name: 'Studio Hum',
        artist: 'Shafaex Tape',
        mood: 'Deep Am9',
        duration: 60,
        synth: 'pad',
        notes: [220.0, 261.63, 329.63, 493.88],
        freq: 700,
        amp: 0.044,
        colors: ['#34d399', '#064e3b', '#022c2244'],
        tint: '#136b54',
        rain: false,
        trees: true
      },
      {
        id: 't8',
        playlist: 'focus',
        name: 'Soft Horizon',
        artist: 'Shafaex Tape',
        mood: 'Calm Dm9',
        duration: 60,
        synth: 'pad',
        notes: [146.83, 220.0, 261.63, 329.63],
        freq: 740,
        amp: 0.046,
        colors: ['#f472b6', '#312e81', '#1e1b4b44'],
        tint: '#6b3a7d',
        rain: true,
        trees: false
      }
    ];

    const playlists = {
      field: { id: 'field', name: 'Field Recordings', sub: 'Ambient soundscapes by Shafaex', tint: '#3f5f5a' },
      focus: { id: 'focus', name: 'Deep Focus', sub: 'Generative Web Audio chord pads', tint: '#2b4770' },
      liked: { id: 'liked', name: 'Liked Songs', sub: 'Your saved soundscapes & sessions', tint: '#4c3691' }
    };

    function makeDefaultState() {
      return {
        playlist: 'field',
        trackId: 't1',
        pos: 0,
        volume: 0.72,
        muted: false,
        shuffle: false,
        repeat: false,
        showQueue: false,
        query: '',
        likes: { t1: false, t2: true, t3: false, t4: false, t5: true, t6: false, t7: true, t8: false }
      };
    }

    const s =
      sessions.spotify && sessions.spotify.trackId && sessions.spotify.likes && !Array.isArray(sessions.spotify.likes)
        ? sessions.spotify
        : (sessions.spotify = makeDefaultState());

    function getCoverUrl(tr) {
      const cacheKey = 'sp-art-' + tr.id;
      if (cache.has(cacheKey)) return cache.get(cacheKey);
      const idx = tracks.indexOf(tr);
      const cv = surface(240, 240);
      const c = cv.getContext('2d');
      const r = seed(797 + idx * 17);
      paintRect(c, 0, 0, 240, 240, gradient(c, 0, 0, 240, 240, tr.colors[0], tr.colors[1]));
      disk(c, 152, 78, 46, 'rgba(255,250,214,0.88)');
      for (let j = 0; j < 12; j++) {
        c.beginPath();
        c.moveTo(0, 240);
        for (let x = 0; x <= 240; x += 6)
          c.lineTo(x, 112 + j * 10 + sin(0.04 * x - j * 0.6) * 12 + (tr.trees ? r() * 22 : 0));
        c.lineTo(240, 240);
        c.fillStyle = tr.colors[2];
        c.fill();
      }
      for (let j = 0; j < 1400; j++) paintRect(c, r() * 240, r() * 240, 0.9, tr.rain ? 6 : 1.1, '#ffffff26');
      const url = cv.toDataURL('image/png');
      cache.set(cacheKey, url);
      return url;
    }

    const fmtSec = (sec) => {
      const n = Math.max(0, Math.floor(sec));
      return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
    };

    const currentTrack = () => tracks.find((t) => t.id === s.trackId) || tracks[0];
    const playlistTracks = (plId) => {
      const q = s.query.trim().toLowerCase();
      let list =
        plId === 'liked' ? tracks.filter((t) => s.likes[t.id]) : tracks.filter((t) => t.playlist === plId);
      if (q) {
        list = tracks.filter(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            t.artist.toLowerCase().includes(q) ||
            t.mood.toLowerCase().includes(q)
        );
      }
      return list;
    };

    // Header chrome: Spotify mark + search input + Queue & Reset buttons
    const titleWrap = el('span', 'sp-title-wrap');
    titleWrap.innerHTML = spMarkSvg + '<span class="sp-title-app">Spotify</span>';
    const search = el('input', 'sp-search');
    search.type = 'search';
    search.placeholder = 'Search soundscapes or mood…';
    search.setAttribute('aria-label', 'Search tracks');
    search.value = s.query;
    search.oninput = () => {
      s.query = search.value;
      renderStage();
    };
    titleWrap.append(search);
    title.replaceChildren(titleWrap);

    const qBtn = el('button', 'ctl sp-head-btn', 'Queue');
    qBtn.type = 'button';
    qBtn.title = 'Toggle Now Playing queue';
    qBtn.onclick = () => {
      s.showQueue = !s.showQueue;
      syncQueueVisibility();
    };

    const resetBtn = el('button', 'ctl sp-head-btn', 'Reset');
    resetBtn.type = 'button';
    resetBtn.title = 'Reset Spotify player';
    resetBtn.onclick = () => {
      stop();
      Object.assign(s, makeDefaultState());
      search.value = '';
      renderAll();
    };
    controls.append(qBtn, resetBtn);

    // 3-Zone Workspace Shell + Persistent Bottom Player Bar
    const app = box(viewer, 'sp-app');
    const body = box(app, 'sp-body');
    const side = box(body, 'sp-side');
    const stage = box(body, 'sp-main');
    const queuePane = box(body, 'sp-queue');
    const player = box(app, 'sp-player');

    // Web Audio Soundscape & Pad Engine
    let ctxAudio = null;
    let activeNodes = [];
    let filterNode = null;
    let masterGain = null;
    let run = false;
    let tickId = 0;
    let lastTs = 0;

    function clearNodes() {
      activeNodes.forEach((n) => {
        try {
          n.stop?.();
          n.disconnect?.();
        } catch {}
      });
      activeNodes = [];
      filterNode = null;
      masterGain = null;
    }

    function startAudioFor(tr) {
      if (!ctxAudio) ctxAudio = new AudioContext();
      clearNodes();
      filterNode = ctxAudio.createBiquadFilter();
      filterNode.type = 'lowpass';
      filterNode.frequency.value = tr.freq;

      masterGain = ctxAudio.createGain();
      masterGain.gain.value = 0;
      filterNode.connect(masterGain).connect(ctxAudio.destination);

      if (tr.synth === 'noise') {
        const buf = ctxAudio.createBuffer(1, ctxAudio.sampleRate * 3, ctxAudio.sampleRate);
        const samples = buf.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        const src = ctxAudio.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(filterNode);
        src.start();
        activeNodes.push(src, filterNode, masterGain);
      } else {
        // Gentle musical chord pad via detuned sine/triangle voices
        const notes = tr.notes || [261.63, 329.63, 392.0];
        notes.forEach((hz, idx) => {
          const osc = ctxAudio.createOscillator();
          const voiceGain = ctxAudio.createGain();
          osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
          osc.frequency.value = hz;
          osc.detune.value = (idx - 1.5) * 4;
          voiceGain.gain.value = 0.24 / notes.length;
          osc.connect(voiceGain).connect(filterNode);
          osc.start();
          activeNodes.push(osc, voiceGain);
        });
        activeNodes.push(filterNode, masterGain);
      }
      ctxAudio.resume().catch(() => {
        if (run) stop();
      });
      applyGain();
    }

    function applyGain() {
      if (!masterGain || !ctxAudio) return;
      const tr = currentTrack();
      const vol = s.muted ? 0 : s.volume;
      const mod =
        tr.synth === 'noise'
          ? 0.72 + 0.28 * sin(s.pos * (tr.rate || 0.8))
          : 0.78 + 0.22 * sin(s.pos * 0.55);
      masterGain.gain.setTargetAtTime(tr.amp * vol * mod, ctxAudio.currentTime, 0.08);
    }

    function stop() {
      if (!run && !ctxAudio) return;
      clearInterval(tickId);
      run = false;
      clearNodes();
      if (ctxAudio) {
        ctxAudio.close().catch(() => {});
        ctxAudio = null;
      }
      syncPlaybackUI();
    }

    function togglePlay() {
      if (run) {
        stop();
        return;
      }
      try {
        startAudioFor(currentTrack());
        lastTs = performance.now();
        run = true;
        tickId = setInterval(tick, 120);
        syncPlaybackUI();
      } catch {
        stop();
      }
    }

    function pickTrack(tr, autoPlay = true) {
      s.trackId = tr.id;
      s.pos = 0;
      if (run) {
        try {
          startAudioFor(tr);
        } catch {
          stop();
        }
      } else if (autoPlay) {
        togglePlay();
        return;
      }
      renderAll();
    }

    function stepTrack(dir) {
      const list = playlistTracks(s.playlist);
      const pool = list.length ? list : tracks;
      const idx = pool.findIndex((t) => t.id === s.trackId);
      let nextIdx;
      if (s.shuffle && pool.length > 1) {
        nextIdx = (idx + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
      } else {
        nextIdx = idx < 0 ? 0 : (idx + dir + pool.length) % pool.length;
      }
      pickTrack(pool[nextIdx], run);
    }

    function tick() {
      const now = performance.now();
      s.pos += (now - lastTs) / 1000;
      lastTs = now;
      const tr = currentTrack();
      if (s.pos >= tr.duration) {
        if (s.repeat) {
          s.pos = 0;
        } else {
          stepTrack(1);
          return;
        }
      }
      applyGain();
      syncProgress();
    }

    // Persistent Bottom Player Bar elements
    const plLeft = box(player, 'sp-pl-left');
    const plThumb = el('img', 'sp-pl-art');
    plThumb.alt = '';
    const plMeta = box(plLeft, 'sp-pl-meta');
    const plName = el('strong', '', '');
    const plArt = el('span', '', '');
    plMeta.append(plName, plArt);
    const plLike = el('button', 'sp-icon-btn sp-like-btn');
    plLike.type = 'button';
    plLike.title = 'Save to Liked Songs';
    plLike.onclick = () => {
      const tr = currentTrack();
      s.likes[tr.id] = !s.likes[tr.id];
      renderAll();
    };
    plLeft.append(plThumb, plMeta, plLike);

    const plCenter = box(player, 'sp-pl-center');
    const plBtns = box(plCenter, 'sp-pl-btns');
    const shufBtn = el('button', 'sp-icon-btn');
    shufBtn.type = 'button';
    shufBtn.title = 'Shuffle';
    shufBtn.setAttribute('aria-label', 'Shuffle');
    shufBtn.innerHTML = spIco('M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5');
    shufBtn.onclick = () => {
      s.shuffle = !s.shuffle;
      syncPlaybackUI();
    };

    const prevBtn = el('button', 'sp-icon-btn');
    prevBtn.type = 'button';
    prevBtn.title = 'Previous';
    prevBtn.setAttribute('aria-label', 'Previous track');
    prevBtn.innerHTML = spIco('M19 20 9 12l10-8v16ZM5 19V5');
    prevBtn.onclick = () => stepTrack(-1);

    const playBtn = el('button', 'sp-play-btn');
    playBtn.type = 'button';
    playBtn.setAttribute('aria-label', 'Play');
    playBtn.onclick = togglePlay;

    const nextBtn = el('button', 'sp-icon-btn');
    nextBtn.type = 'button';
    nextBtn.title = 'Next';
    nextBtn.setAttribute('aria-label', 'Next track');
    nextBtn.innerHTML = spIco('M5 4l10 8-10 8V4ZM19 5v14');
    nextBtn.onclick = () => stepTrack(1);

    const repBtn = el('button', 'sp-icon-btn');
    repBtn.type = 'button';
    repBtn.title = 'Repeat track';
    repBtn.setAttribute('aria-label', 'Repeat track');
    repBtn.innerHTML = spIco('M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3');
    repBtn.onclick = () => {
      s.repeat = !s.repeat;
      syncPlaybackUI();
    };
    plBtns.append(shufBtn, prevBtn, playBtn, nextBtn, repBtn);

    const plSeekRow = box(plCenter, 'sp-seek-row');
    const curTimeEl = el('span', 'sp-time', '0:00');
    const seekInp = el('input', 'sp-range');
    seekInp.type = 'range';
    seekInp.min = '0';
    seekInp.max = '60';
    seekInp.value = String(Math.floor(s.pos));
    seekInp.setAttribute('aria-label', 'Seek position');
    seekInp.oninput = () => {
      s.pos = Number(seekInp.value);
      syncProgress();
    };
    const totTimeEl = el('span', 'sp-time', '1:00');
    plSeekRow.append(curTimeEl, seekInp, totTimeEl);

    const plRight = box(player, 'sp-pl-right');
    const muteBtn = el('button', 'sp-icon-btn');
    muteBtn.type = 'button';
    muteBtn.title = 'Mute or unmute';
    muteBtn.setAttribute('aria-label', 'Toggle mute');
    muteBtn.onclick = () => {
      s.muted = !s.muted;
      applyGain();
      syncVolume();
    };
    const volInp = el('input', 'sp-range sp-vol');
    volInp.type = 'range';
    volInp.min = '0';
    volInp.max = '100';
    volInp.value = String(Math.round(s.volume * 100));
    volInp.setAttribute('aria-label', 'Volume');
    volInp.oninput = () => {
      s.volume = Number(volInp.value) / 100;
      if (s.volume > 0 && s.muted) s.muted = false;
      applyGain();
      syncVolume();
    };
    plRight.append(muteBtn, volInp);

    function syncProgress() {
      const tr = currentTrack();
      const val = clamp(Math.floor(s.pos), 0, tr.duration);
      seekInp.max = String(tr.duration);
      seekInp.value = String(val);
      seekInp.style.setProperty('--pct', ((val / tr.duration) * 100).toFixed(1) + '%');
      curTimeEl.textContent = fmtSec(val);
      totTimeEl.textContent = fmtSec(tr.duration);
    }

    function syncVolume() {
      const pct = s.muted ? 0 : Math.round(s.volume * 100);
      volInp.value = String(pct);
      volInp.style.setProperty('--pct', pct + '%');
      muteBtn.innerHTML = spIco(
        pct === 0
          ? 'M11 5 6 9H2v6h4l5 4V5ZM22 9l-6 6M16 9l6 6'
          : 'M11 5 6 9H2v6h4l5 4V5ZM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14'
      );
    }

    function syncQueueVisibility() {
      const show = s.showQueue || panel.classList.contains('big');
      queuePane.hidden = !show;
      press(qBtn, show);
    }

    function syncPlaybackUI() {
      const tr = currentTrack();
      const liked = !!s.likes[tr.id];
      plThumb.src = getCoverUrl(tr);
      plName.textContent = tr.name;
      plArt.textContent = tr.artist + ' · ' + tr.mood;
      plLike.classList.toggle('is-liked', liked);
      plLike.innerHTML = spIco(liked ? 'M20 6 9 17l-5-5' : 'M12 5v14M5 12h14');
      playBtn.innerHTML = run
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12 8 5.2Z"/></svg>';
      playBtn.setAttribute('aria-label', run ? 'Pause' : 'Play');
      shufBtn.classList.toggle('is-on', s.shuffle);
      press(shufBtn, s.shuffle);
      repBtn.classList.toggle('is-on', s.repeat);
      press(repBtn, s.repeat);
      app.classList.toggle('is-playing', run);
      syncProgress();
      syncVolume();

      const heroPlay = stage.querySelector('.sp-hero-play');
      if (heroPlay) {
        heroPlay.innerHTML = playBtn.innerHTML;
        heroPlay.setAttribute('aria-label', run ? 'Pause playlist' : 'Play playlist');
      }
      stage.querySelectorAll('.sp-row').forEach((r) => {
        const active = r.dataset.id === tr.id;
        r.classList.toggle('is-cur', active);
        r.classList.toggle('is-playing', active && run);
      });
    }

    function renderSidebar() {
      side.replaceChildren();
      side.append(el('div', 'sp-side-sec', 'Your Library'));
      const likedCount = Object.values(s.likes).filter(Boolean).length;
      for (const pl of Object.values(playlists)) {
        const count =
          pl.id === 'liked' ? likedCount : tracks.filter((t) => t.playlist === pl.id).length;
        const b = el('button', 'sp-pl-item' + (s.playlist === pl.id ? ' is-on' : ''));
        b.type = 'button';
        const sample = pl.id === 'liked' ? tracks.find((t) => s.likes[t.id]) || tracks[0] : tracks.find((t) => t.playlist === pl.id);
        b.innerHTML =
          '<span class="sp-pl-ico" style="background:' +
          pl.tint +
          '">' +
          (pl.id === 'liked' ? '♥' : pl.id === 'field' ? '≈' : '♪') +
          '</span>' +
          '<div class="sp-pl-txt"><b>' +
          pl.name +
          '</b><span>' +
          count +
          (count === 1 ? ' track' : ' tracks') +
          '</span></div>';
        if (sample && pl.id !== 'liked') {
          const icoEl = b.querySelector('.sp-pl-ico');
          icoEl.style.backgroundImage = 'url("' + getCoverUrl(sample) + '")';
          icoEl.textContent = '';
        }
        b.onclick = () => {
          s.playlist = pl.id;
          s.query = '';
          search.value = '';
          renderAll();
        };
        side.append(b);
      }
    }

    function renderStage() {
      stage.replaceChildren();
      const pl = playlists[s.playlist] || playlists.field;
      const list = playlistTracks(s.playlist);
      const tr = currentTrack();
      const heroTrack = list.find((t) => t.id === tr.id) || list[0] || tr;

      const hero = box(stage, 'sp-hero');
      hero.style.setProperty('--sp-tint', s.query ? '#2c3d55' : heroTrack.tint || pl.tint);
      const art = el('img', 'sp-hero-art');
      art.alt = '';
      art.src = getCoverUrl(heroTrack);
      const meta = box(hero, 'sp-hero-meta');
      meta.append(
        el('span', 'sp-hero-kicker', s.query ? 'Search results' : 'Playlist'),
        el('h2', 'sp-hero-title', s.query ? '"' + s.query.trim() + '"' : pl.name),
        el('p', 'sp-hero-sub', pl.sub + ' · ' + list.length + (list.length === 1 ? ' track' : ' tracks'))
      );

      const hActs = box(meta, 'sp-hero-acts');
      const hPlay = el('button', 'sp-hero-play');
      hPlay.type = 'button';
      hPlay.onclick = () => {
        if (!list.length) return;
        if (!list.some((t) => t.id === s.trackId)) pickTrack(list[0], true);
        else togglePlay();
      };
      const hShuf = el('button', 'sp-hero-chip' + (s.shuffle ? ' is-on' : ''), 'Shuffle');
      hShuf.type = 'button';
      hShuf.onclick = () => {
        s.shuffle = !s.shuffle;
        renderStage();
        syncPlaybackUI();
      };
      hActs.append(hPlay, hShuf);
      hero.append(art, meta);

      const tbl = box(stage, 'sp-tracks');
      const head = box(tbl, 'sp-th');
      head.innerHTML = '<span>#</span><span>Title</span><span>Mood</span><span></span><span>Time</span>';

      if (!list.length) {
        tbl.append(el('div', 'sp-empty', s.playlist === 'liked' ? 'Save a track with + to add it here.' : 'No matching tracks.'));
      } else {
        list.forEach((item, i) => {
          const isCur = item.id === s.trackId;
          const liked = !!s.likes[item.id];
          const row = box(tbl, 'sp-row' + (isCur ? ' is-cur' : '') + (isCur && run ? ' is-playing' : ''));
          row.dataset.id = item.id;

          const num = box(row, 'sp-num');
          num.innerHTML = '<span class="sp-idx">' + (i + 1) + '</span><span class="sp-eq"><i></i><i></i><i></i></span>';

          const mainBtn = el('button', 'sp-track-btn');
          mainBtn.type = 'button';
          mainBtn.innerHTML =
            '<img class="sp-row-art" src="' +
            getCoverUrl(item) +
            '" alt=""><span class="sp-row-txt"><b>' +
            item.name +
            '</b><small>' +
            item.artist +
            '</small></span>';
          mainBtn.onclick = () => {
            if (item.id === s.trackId) togglePlay();
            else pickTrack(item, true);
          };

          const mood = el('span', 'sp-mood', item.mood);
          const fav = el('button', 'sp-row-like' + (liked ? ' is-liked' : ''));
          fav.type = 'button';
          fav.title = liked ? 'Remove from Liked Songs' : 'Save to Liked Songs';
          fav.setAttribute('aria-label', (liked ? 'Unlike ' : 'Like ') + item.name);
          fav.innerHTML = spIco(liked ? 'M20 6 9 17l-5-5' : 'M12 5v14M5 12h14');
          fav.onclick = (e) => {
            e.stopPropagation();
            s.likes[item.id] = !s.likes[item.id];
            renderAll();
          };
          const dur = el('span', 'sp-dur', fmtSec(item.duration));
          row.append(num, mainBtn, mood, fav, dur);
        });
      }
    }

    function renderQueue() {
      queuePane.replaceChildren();
      const tr = currentTrack();
      queuePane.append(el('div', 'sp-q-head', 'Now Playing'));

      const card = box(queuePane, 'sp-q-card');
      const img = el('img', 'sp-q-art');
      img.alt = '';
      img.src = getCoverUrl(tr);
      const info = box(card, 'sp-q-info');
      info.innerHTML =
        '<b>' +
        tr.name +
        '</b><span>' +
        tr.artist +
        '</span><small>' +
        tr.mood +
        ' · ' +
        (tr.synth === 'pad' ? 'Web Audio synth pad' : 'Filtered field ambient') +
        '</small>';
      card.append(img, info);

      queuePane.append(el('div', 'sp-q-head', 'Next in Queue'));
      const upList = box(queuePane, 'sp-q-list');
      const list = playlistTracks(s.playlist);
      const pool = list.length ? list : tracks;
      const curIdx = pool.findIndex((t) => t.id === tr.id);
      const upcoming = [];
      for (let i = 1; i <= Math.min(4, pool.length - 1); i++) {
        upcoming.push(pool[(curIdx + i) % pool.length]);
      }
      upcoming.forEach((next) => {
        const b = el('button', 'sp-q-row');
        b.type = 'button';
        b.innerHTML =
          '<img src="' +
          getCoverUrl(next) +
          '" alt=""><span><b>' +
          next.name +
          '</b><small>' +
          next.artist +
          '</small></span>';
        b.onclick = () => pickTrack(next, true);
        upList.append(b);
      });
    }

    function renderAll() {
      renderSidebar();
      renderStage();
      renderQueue();
      syncQueueVisibility();
      syncPlaybackUI();
    }

    const onKey = (e) => {
      if (e.code === 'Space' && !e.target.closest('input,textarea,button')) {
        e.preventDefault();
        togglePlay();
      }
    };
    panel.addEventListener('keydown', onKey);

    let lastBig = panel.classList.contains('big');
    const resizeObs = new ResizeObserver(() => {
      const nowBig = panel.classList.contains('big');
      if (nowBig !== lastBig) {
        lastBig = nowBig;
        syncQueueVisibility();
      }
    });
    resizeObs.observe(panel);

    setEsc(() => {
      if (s.query) {
        s.query = '';
        search.value = '';
        renderStage();
        return true;
      }
      return false;
    });

    setCleanup(() => {
      stop();
      resizeObs.disconnect();
      panel.removeEventListener('keydown', onKey);
    });

    renderAll();
  }
  function other(tool, ctx) {
    const launchers = {
      photoshop,
      fcp: film,
      github: repo,
      vscode: vscodeApp,
      'react-native': timerApp,
      excel: excelApp,
      analytics,
      ads,
      meta,
      notion,
      spotify
    };
    launchers[tool](ctx);
  }

  function syncDesktopState() {
    const hasActive = Boolean(activeWin && !activeWin.minimized && !activeWin.closing);
    const fillScreen =
      hasActive && activeWin.expanded && fullScreenTools.has(activeWin.tool) && !activeWin.panel.hidden;
    root.classList.toggle('workspace-full', fillScreen);
    q('.mba-dock-floor').inert = fillScreen;

    const runningSet = new Set();
    const minSet = new Set();
    for (const win of windows.values()) {
      if (win.closing) continue;
      const idx = apps.indexOf(win.appBtn);
      if (idx >= 0) {
        runningSet.add(idx);
        if (win.minimized) minSet.add(idx);
      }
      const isActive = win === activeWin && !win.minimized;
      win.panel.classList.toggle('is-active', isActive);
      win.panel.classList.toggle('is-inactive', !isActive);
      win.panel.classList.toggle('big', win.expanded);
      win.zoomBtn.setAttribute('aria-pressed', String(win.expanded));
      win.zoomBtn.setAttribute('aria-label', win.expanded ? 'Exit full screen' : 'Enter full screen');
      positionWindow(win);
    }

    apps.forEach((b) => {
      const win = windows.get(b.dataset.tool);
      const isRunning = Boolean(win && !win.closing);
      const isMin = Boolean(isRunning && win.minimized);
      const isFocused = Boolean(hasActive && activeWin.appBtn === b);
      b.toggleAttribute('data-minimized', isMin);
      b.setAttribute('aria-expanded', String(isFocused));
    });

    const activeIdx = hasActive ? apps.indexOf(activeWin.appBtn) : -1;
    onState({ activeIndex: activeIdx, running: runningSet, minimized: minSet });

    q('#mba-app-name').textContent = hasActive
      ? activeWin.appBtn.dataset.mb || activeWin.appBtn.getAttribute('aria-label')
      : 'Essentials';
    root
      .querySelectorAll('.mba-mb-item')
      .forEach(
        (n, i) =>
          (n.textContent = (hasActive ? ['File', 'Edit', 'View'] : ['Creative', 'Development', 'Marketing'])[i])
      );
  }

  function topVisibleWindow(exclude = null) {
    let best = null;
    for (const win of windows.values()) {
      if (win === exclude || win.minimized || win.closing || win.panel.hidden) continue;
      if (!best || win.zIndex > best.zIndex) best = win;
    }
    return best;
  }

  function focusWindow(win) {
    if (!win || win.closing || win.minimized) return;
    if (activeWin === win && !win.panel.classList.contains('is-inactive')) return;
    win.zIndex = ++topZ;
    win.panel.style.zIndex = String(win.zIndex);
    activeWin = win;
    syncDesktopState();
  }

  function baseTransform(win) {
    return win.expanded ? '' : `translate3d(${win.x}px,${win.y}px,0) `;
  }

  // 100% GPU-composited transform + opacity animations (zero clip-path software repaint, 60/120fps).
  function dockGlideFrames(win, direction) {
    const a = win.panel.getBoundingClientRect();
    const dest = win.appBtn.getBoundingClientRect();
    const destX = dest.left + dest.width / 2;
    const destY = dest.top + dest.height / 2;
    const oxRatio = clamp((destX - a.left) / Math.max(1, a.width), 0, 1);
    const oxPx = a.left + oxRatio * a.width;
    const dx = destX - oxPx;
    const dy = destY - a.bottom;
    const base = baseTransform(win);
    win.panel.style.transformOrigin = `${(oxRatio * 100).toFixed(2)}% 100%`;

    const tf = (px, py, sx, sy) =>
      `${base}translate3d(${(dx * px).toFixed(2)}px,${(dy * py).toFixed(2)}px,0) scale3d(${sx},${sy},1)`;

    if (direction === 'in') {
      return [
        { offset: 0, transform: tf(0, 0, 1, 1), opacity: 1 },
        { offset: 0.38, transform: tf(0.35, 0.4, 0.62, 0.72), opacity: 1 },
        { offset: 0.78, transform: tf(0.82, 0.86, 0.18, 0.24), opacity: 0.86 },
        { offset: 1, transform: tf(1, 1, 0.04, 0.04), opacity: 0 }
      ];
    }
    return [
      { offset: 0, transform: tf(1, 1, 0.04, 0.04), opacity: 0 },
      { offset: 0.24, transform: tf(0.7, 0.74, 0.26, 0.34), opacity: 0.92 },
      { offset: 0.68, transform: tf(0.16, 0.2, 0.86, 0.92), opacity: 1 },
      { offset: 1, transform: tf(0, 0, 1, 1), opacity: 1 }
    ];
  }

  function openFrames(win, switching) {
    win.panel.style.transformOrigin = '50% 50%';
    const base = baseTransform(win);
    if (switching) {
      return [
        { transform: base + 'translate3d(0, 4px, 0) scale3d(.976, .976, 1)', opacity: 0.55 },
        { transform: base + 'translate3d(0, 0, 0) scale3d(1, 1, 1)', opacity: 1 }
      ];
    }
    return [
      { transform: base + 'translate3d(0, 10px, 0) scale3d(.935, .935, 1)', opacity: 0 },
      { transform: base + 'translate3d(0, 0, 0) scale3d(1, 1, 1)', opacity: 1 }
    ];
  }

  function createWindow(b) {
    const tool = b.dataset.tool;
    const panelEl = el('div', 'su-panel is-active');
    panelEl.setAttribute('role', 'region');
    panelEl.tabIndex = -1;
    const headerEl = box(panelEl, 'su-header');
    headerEl.innerHTML = trafficMarkup;
    const [closeBtn, minBtn, zoomBtn] = headerEl.querySelector('.su-traffic').children;
    const titleEl = headerEl.querySelector('.su-category');
    const controlsEl = headerEl.querySelector('.su-controls');
    const viewerEl = box(panelEl, 'su-viewer');
    const win = {
      tool,
      appBtn: b,
      panel: panelEl,
      bar: headerEl,
      title: titleEl,
      controls: controlsEl,
      viewer: viewerEl,
      closeBtn,
      minBtn,
      zoomBtn,
      x: 0,
      y: 0,
      savedX: 0,
      savedY: 0,
      expanded: false,
      minimized: false,
      closing: false,
      zIndex: ++topZ,
      drag: null,
      cleanup: noop,
      esc: null,
      moveAnim: null
    };
    panelEl.style.zIndex = String(win.zIndex);

    panelEl.addEventListener(
      'pointerdown',
      () => {
        if (!win.minimized && !win.closing) focusWindow(win);
      },
      true
    );

    closeBtn.onclick = (e) => {
      e.stopPropagation();
      closeWindow(win);
    };
    minBtn.onclick = (e) => {
      e.stopPropagation();
      minimizeWindow(win);
    };
    zoomBtn.onclick = (e) => {
      e.stopPropagation();
      resizeWindow(win, !win.expanded);
    };
    headerEl.ondblclick = (e) => {
      if (!e.target.closest('button,a,input,select')) resizeWindow(win, !win.expanded);
    };
    headerEl.onpointerdown = (e) => {
      if (win.expanded || win.minimized || win.closing || e.button !== 0 || e.target.closest('button,a,input,select'))
        return;
      focusWindow(win);
      win.moveAnim?.cancel();
      headerEl.setPointerCapture(e.pointerId);
      panelEl.classList.add('is-dragging');
      win.drag = {
        x: e.clientX - (parseFloat(panelEl.style.getPropertyValue('--x')) || 0),
        y: e.clientY - (parseFloat(panelEl.style.getPropertyValue('--y')) || 0),
        id: e.pointerId
      };
    };
    headerEl.onpointermove = (e) => {
      if (win.drag && e.pointerId === win.drag.id) {
        win.x = e.clientX - win.drag.x;
        win.y = e.clientY - win.drag.y;
        positionWindow(win);
      }
    };
    const endDrag = () => {
      if (!win.drag) return;
      win.drag = null;
      panelEl.classList.remove('is-dragging');
    };
    headerEl.onpointerup = endDrag;
    headerEl.onlostpointercapture = endDrag;

    space.append(panelEl);
    windows.set(tool, win);
    return win;
  }

  function dismissOthersImmediate(exceptTool) {
    let hadVisible = false;
    for (const [key, otherWin] of [...windows.entries()]) {
      if (key === exceptTool) continue;
      if (!otherWin.minimized && !otherWin.closing) {
        hadVisible = true;
        otherWin.moveAnim?.cancel();
        otherWin.cleanup();
        otherWin.cleanup = noop;
        otherWin.esc = null;
        otherWin.panel.remove();
        windows.delete(key);
      }
    }
    return hadVisible;
  }

  function open(b) {
    const tool = b.dataset.tool;
    let win = windows.get(tool);

    // If a previous close animation is mid-flight, finish tearing it down immediately before reopening.
    if (win?.closing) {
      win.moveAnim?.cancel();
      win.cleanup();
      win.panel.remove();
      windows.delete(tool);
      win = null;
    }

    if (win && !win.minimized) {
      win.drag = null;
      win.panel.classList.remove('is-dragging');
      if (activeWin !== win) {
        focusWindow(win);
      } else if (win.expanded || win.x || win.y) {
        resizeWindow(win, false, true);
      }
      if (b.matches(':focus-visible')) win.closeBtn.focus({ preventScroll: true });
      return;
    }

    // Only one app window stays open on screen at a time (minimized apps remain in the Dock).
    const switching = dismissOthersImmediate(tool);

    if (win && win.minimized) {
      win.drag = null;
      win.panel.classList.remove('is-dragging');
      win.moveAnim?.cancel();
      win.minimized = false;
      win.panel.hidden = false;
      win.panel.inert = false;
      win.zIndex = ++topZ;
      win.panel.style.zIndex = String(win.zIndex);
      activeWin = win;
      syncDesktopState();
      win.moveAnim = animate(win.panel, dockGlideFrames(win, 'out'), 270, 0, 'cubic-bezier(.16, 1, .3, 1)');
      if (b.matches(':focus-visible')) win.closeBtn.focus({ preventScroll: true });
      return;
    }

    win = createWindow(b);
    activeWin = win;
    launch(win);
    syncDesktopState();
    win.moveAnim = animate(
      win.panel,
      openFrames(win, switching),
      switching ? 145 : 195,
      0,
      'cubic-bezier(.16, 1, .3, 1)'
    );
    if (b.matches(':focus-visible')) win.closeBtn.focus({ preventScroll: true });
  }

  function minimizeWindow(win) {
    if (!win || win.minimized || win.closing) return;
    win.moveAnim?.cancel();
    win.drag = null;
    win.panel.classList.remove('is-dragging');
    const wasFocused = win.panel.contains(document.activeElement);
    if (win.expanded) {
      win.expanded = false;
      win.x = win.savedX;
      win.y = win.savedY;
      syncDesktopState();
    }
    const frames = dockGlideFrames(win, 'in');
    win.minimized = true;
    win.panel.inert = true;
    if (activeWin === win) activeWin = topVisibleWindow(win);
    syncDesktopState();
    win.moveAnim = animate(win.panel, frames, 275, 0, 'cubic-bezier(.4, 0, .2, 1)');
    const finish = () => {
      if (win.minimized && !win.closing) {
        win.panel.hidden = true;
      }
    };
    if (win.moveAnim) {
      const dismissal = win.moveAnim;
      dismissal.effect.updateTiming({ fill: 'forwards' });
      dismissal.onfinish = () => {
        if (win.moveAnim !== dismissal) return;
        finish();
        dismissal.cancel();
      };
    } else finish();
    if (wasFocused) win.appBtn.focus({ preventScroll: true });
  }

  function closeWindow(win) {
    if (!win || win.closing) return;
    win.moveAnim?.cancel();
    win.drag = null;
    win.panel.classList.remove('is-dragging');
    const wasFocused = win.panel.contains(document.activeElement);
    win.closing = true;
    win.panel.inert = true;
    win.cleanup();
    win.cleanup = noop;
    win.esc = null;
    win.panel.style.transformOrigin = '50% 50%';
    const prefix = baseTransform(win);
    if (activeWin === win) activeWin = topVisibleWindow(win);
    syncDesktopState();
    win.moveAnim = animate(
      win.panel,
      [
        { transform: prefix + 'translate3d(0, 0, 0) scale3d(1, 1, 1)', opacity: 1 },
        { transform: prefix + 'translate3d(0, 5px, 0) scale3d(.94, .94, 1)', opacity: 0 }
      ],
      135,
      0,
      'cubic-bezier(.4, 0, 1, 1)'
    );
    const finish = () => {
      if (windows.get(win.tool) === win) windows.delete(win.tool);
      win.panel.remove();
      syncDesktopState();
    };
    if (win.moveAnim) {
      const dismissal = win.moveAnim;
      dismissal.effect.updateTiming({ fill: 'forwards' });
      dismissal.onfinish = () => {
        if (win.moveAnim !== dismissal) return;
        finish();
        dismissal.cancel();
      };
    } else finish();
    if (wasFocused) win.appBtn.focus({ preventScroll: true });
  }

  function resizeWindow(win, big, center = false) {
    if (!win || win.minimized || win.closing || (win.expanded === big && !center)) return;
    focusWindow(win);
    win.moveAnim?.cancel();
    win.drag = null;
    win.panel.classList.remove('is-dragging');
    win.panel.style.transformOrigin = '50% 50%';
    const before = win.panel.getBoundingClientRect();
    if (big) {
      win.savedX = win.x;
      win.savedY = win.y;
      win.expanded = true;
    } else {
      win.expanded = false;
      win.x = center ? 0 : win.savedX;
      win.y = center ? 0 : win.savedY;
      if (center) win.savedX = win.savedY = 0;
    }
    syncDesktopState();
    const after = win.panel.getBoundingClientRect();
    const base = baseTransform(win);
    if (!after.width || !after.height) return;
    const dx = before.left - after.left + (before.width - after.width) / 2;
    const dy = before.top - after.top + (before.height - after.height) / 2;
    win.moveAnim = animate(
      win.panel,
      [
        {
          transform:
            base +
            'translate3d(' +
            dx.toFixed(2) +
            'px,' +
            dy.toFixed(2) +
            'px,0) scale3d(' +
            (before.width / after.width).toFixed(4) +
            ',' +
            (before.height / after.height).toFixed(4) +
            ',1)'
        },
        { transform: base + 'translate3d(0,0,0) scale3d(1,1,1)' }
      ],
      245,
      0,
      'cubic-bezier(.2, 0, 0, 1)'
    );
  }

  // Clicking empty desktop wallpaper unfocuses active windows (authentic macOS Finder/Desktop focus).
  space.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.su-panel')) return;
    if (!activeWin || activeWin.expanded) return;
    activeWin = null;
    syncDesktopState();
  });

  new ResizeObserver(() => {
    for (const win of windows.values()) {
      if (!win.minimized && !win.closing) positionWindow(win);
    }
  }).observe(space);

  function reset() {
    for (const win of windows.values()) {
      win.moveAnim?.cancel();
      win.cleanup();
      win.panel.remove();
    }
    windows.clear();
    cache.clear();
    activeWin = null;
    topZ = 10;
    root.classList.remove('workspace-full');
    q('.mba-dock-floor').inert = false;
    syncDesktopState();
  }
  return { open, reset };
}
