// Desktop-only modules. Each Dock icon owns its own files and undo history.
import * as cm from './vendor/codemirror.js';

const examples = {
  html: [
    [
      'journal.html',
      `<article class="postcard">
  <header>
    <span>Field notes / 01</span>
    <span>Bangladesh</span>
  </header>

  <h1>Dhaka</h1>
  <p>Blue hour on the Buriganga.</p>

  <figure class="river"></figure>

  <footer>
    <b>Shafaex</b>
    <span>23°43′ N · 90°24′ E</span>
  </footer>
</article>`
    ],
    [
      'ticket.html',
      `<article class="ticket">
  <header>
    <b>Boarding pass</b>
    <span>Seat 04A</span>
  </header>

  <h1>DAC → CXB</h1>
  <p>Dhaka to Cox’s Bazar</p>

  <footer>
    <b>Shafayat Uddin</b>
    <span>Gate 06</span>
  </footer>
</article>`
    ]
  ],
  css: [
    [
      'prism.css',
      `.prism {
  width: 37vmin;
  aspect-ratio: 1;
  border-radius: 26%;
  background: linear-gradient(
    135deg,
    #fff692,
    #ff506c 46%,
    #6624e8
  );
  transform:
    rotate(calc(var(--i) * 16deg))
    translateY(-49%);
  box-shadow: 0 6px 16px #270c5355;
}

.prism:hover {
  filter: hue-rotate(65deg);
}`
    ],
    [
      'switch.css',
      `.switch {
  width: 54vmin;
  padding: 3vmin;
  border-radius: 20vmin;
  background: #253056;
  cursor: pointer;
}

.switch::after {
  content: "";
  display: block;
  width: 22vmin;
  aspect-ratio: 1;
  border-radius: 50%;
  background: #ffda79;
  transition: transform .35s;
}

:checked + .switch {
  background: #84cfff;
}

:checked + .switch::after {
  transform: translateX(32vmin);
  background: white;
}`
    ]
  ],
  js: [
    [
      'particles.js',
      `// Move over the canvas to bend the orbit.
function draw(ctx, time, mouse) {
  const petals = 7
  const hue = 160 + mouse.x * 95
  ctx.translate(400, 300)

  for (let i = 0; i < 1800; i++) {
    const a = i * 0.017
    const phase = petals * a + time
    const r = 135 + i / 28 +
      (40 + mouse.y * 44) * Math.sin(phase)

    ctx.fillStyle =
      "hsl(" + (hue + i / 14) + " 98% 71%)"
    ctx.beginPath()
    ctx.arc(
      r * Math.cos(a + time / 6),
      r * Math.sin(a + time / 6),
      1.5 + i / 720, 0, Math.PI * 2
    )
    ctx.fill()
  }
}`
    ],
    [
      'waves.js',
      `function draw(ctx, time, mouse) {
  const height = 60 + mouse.y * 90
  ctx.lineWidth = 2

  for (let i = 0; i < 56; i++) {
    ctx.strokeStyle =
      "hsl(" + (320 + i * 1.6) + " 95% 68%)"
    ctx.beginPath()

    for (let x = 0; x <= 800; x += 3) {
      const a = x / 100 + time
      const y = Math.sin(a + i / 26)
      ctx.lineTo(x, 162 + i * 5 + y * height)
    }
    ctx.stroke()
  }
}`
    ]
  ]
};

// An inline river illustration so the journal needs no network access.
const river = `<svg viewBox="0 0 500 250" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#ff6c46"/><stop offset="1" stop-color="#ffcf7e"/></linearGradient>
<linearGradient id="water" x2="0" y2="1"><stop stop-color="#249caa"/><stop offset="1" stop-color="#075371"/></linearGradient></defs>
<path fill="url(#sky)" d="M0 0H500V166H0z"/>
<circle cx="331" cy="93" r="72" fill="#ffe9a1"/>
<path fill="#cd5148" d="M0 130H13V95H52V77H77V132H89V101H116V69H150V82H162V121H184V109H236V124H263V109H296V141H352V128H365V101H385V133H397V93H430V85H478V70H500V170H0Z"/>
<path fill="#413c64" d="M0 120H28V87H53V102H77V64H95V125H120V99H153V132H180V118H206V136H254V144H307V151H350V138H398V127H419V94H436V113H459V53H481V91H500V170H0Z"/>
<path fill="#092f49" d="M0 102H20V91H44V123H65V138H82V119H99V87L104 74L109 87V119H120Q116 99 143 87L145 77L147 87Q174 99 170 119H181V87L186 74L191 87V119H200V145H217V125H232V150H269V155H384V135H431V116H469V143H500V174H0Z"/>
<path fill="url(#water)" d="M0 166H500V250H0Z"/>
<path fill="#ffd098" d="M262 166H409L363 171H293ZM283 176H380L343 179ZM299 186L354 182L358 185ZM285 193H367L317 197ZM299 201H389L312 204ZM289 210H354L295 213ZM307 219H398L324 223ZM267 231H346L303 234ZM310 243H381L340 245Z"/>
<path fill="#89d5cc" d="M2 177H99L43 180ZM201 186H263L198 188ZM399 176H490L435 180ZM337 200H474L385 204ZM14 211H138L80 214ZM123 235H233L209 239ZM424 228H495L449 232Z"/>
<path fill="#062539" d="M78 197Q166 217 268 190L239 216H111ZM147 202Q149 177 169 177H204Q223 179 225 201ZM110 204L126 169L130 171L117 207ZM40 37Q52 31 63 46Q72 30 88 33Q74 34 63 52Q53 38 40 37ZM174 35Q187 28 195 41Q207 28 219 32Q206 33 195 46Q185 34 174 35ZM206 54Q217 52 221 60Q227 52 236 51Q228 55 221 64Z"/>
</svg>`;
const pageCSS = `
*{box-sizing:border-box}body{margin:0;color:#191e2c;font:4vmin system-ui;background:#fff6e4}
.postcard,.ticket{display:flex;flex-direction:column;height:100dvh;padding:5vmin 6vmin}
header,footer{display:flex;justify-content:space-between;align-items:center;font:600 3.2vmin monospace;letter-spacing:.09em;text-transform:uppercase}
h1{font:900 19vmin/.95 system-ui;letter-spacing:-.075em;margin:3.6vmin 0 1.5vmin}
p{margin:0 0 4vmin;font:italic 5vmin Georgia}
figure.river{margin:0;flex:1;min-height:10vmin;background:center/cover url("data:image/svg+xml,${encodeURIComponent(river)}")}
footer{padding-top:4vmin}footer b{font:700 4vmin system-ui;letter-spacing:-.04em;text-transform:none}
.ticket{background:#dbf45f;justify-content:center;color:#142b25}
.ticket header{border-bottom:1px solid;padding-bottom:5vmin}
.ticket h1{font-size:15vmin;margin-top:8vmin}
.ticket footer{border-top:2px dashed;margin:4vmin 0}
.ticket:after{content:"";height:14vmin;background:repeating-linear-gradient(90deg,#142b25 0 2px,transparent 2px 4px,#142b25 4px 9px,transparent 9px 11px,#142b25 11px 12px,transparent 12px 16px)}`;

const cssStage = `body{background:radial-gradient(ellipse at center,#2c1b4c,#0d0c19 75%);margin:0;display:grid;place-items:center;height:100dvh;overflow:hidden}
.prism{grid-area:1/1;transition:filter .3s}
input{position:absolute;opacity:0;pointer-events:none}
input:focus-visible+label{outline:2px solid white}
@media(prefers-reduced-motion:reduce){*::after,*{transition:none!important;animation:none!important}}`;
const restrictions =
  "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'";
function renderDocument(frame, key, index, text) {
  let body, style;
  if (key === 'html') {
    const template = document.createElement('template');
    template.innerHTML = text;
    // No navigation, external assets or executable content in document previews.
    template.content
      .querySelectorAll('meta,base,link,script,object,embed,iframe,frame,template')
      .forEach((n) => n.remove());
    template.content.querySelectorAll('a,area').forEach((n) => {
      n.removeAttribute('href');
      n.removeAttribute('xlink:href');
    });
    body = template.innerHTML;
    style = pageCSS;
  } else {
    body = index
      ? '<input id="light" type="checkbox"><label for="light" class="switch" aria-label="Toggle switch"></label>'
      : Array.from({ length: 16 }, (_, i) => '<div class="prism" style="--i:' + i + '"></div>').join('');
    style = cssStage + '\n' + text.replaceAll('<', '\\3c ');
  }
  frame.srcdoc =
    '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
    restrictions +
    '"><style>' +
    style +
    '</style><body>' +
    body;
}

// Only this fixed relay runs in the opaque frame. Edited JavaScript runs in a
// disposable worker without DOM access. Limit each draw to one frame in flight.
function canvasRelay() {
  addEventListener(
    'message',
    (event) => {
      if (event.source !== parent || !event.ports.length) return;
      const port = event.ports[0];
      let worker, url;
      const send = (data) => port.postMessage(data);
      function stop() {
        worker?.terminate();
        worker = null;
        if (url) URL.revokeObjectURL(url);
        url = null;
      }
      function launch(source, version) {
        stop();
        const before = `"use strict";
const canvas = new OffscreenCanvas(800,600);
const ctx = canvas.getContext("2d");
let messages = [];
console.log = (...values) => {
  if (messages.length < 10) messages.push(values.join(" ").slice(0,400));
};
`;
        const after = `
self.onmessage = ({data}) => {
  ctx.save();
  ctx.fillStyle = "#0b0e1b";
  ctx.fillRect(0,0,800,600);
  if (typeof draw === "function") draw(ctx, data.time, data.mouse);
  ctx.restore();
  const image = canvas.transferToImageBitmap();
  self.postMessage({image,messages}, [image]);
  messages = [];
};`;
        url = URL.createObjectURL(new Blob([before, source, after], { type: 'text/javascript' }));
        const current = (worker = new Worker(url));
        current.onerror = (e) => {
          e.preventDefault();
          if (current !== worker) return;
          const line = e.lineno - before.split('\n').length + 1;
          send({ version, error: (line > 0 ? 'Line ' + line + ': ' : '') + e.message });
          stop();
        };
        current.onmessage = ({ data }) => {
          if (current === worker && data?.image instanceof ImageBitmap)
            port.postMessage({ ...data, version }, [data.image]);
        };
      }
      port.onmessage = ({ data }) => {
        try {
          if (data.stop) {
            stop();
            return;
          }
          if (data.source !== undefined) launch(data.source, data.version);
          worker?.postMessage({ time: data.time, mouse: data.mouse });
        } catch (e) {
          stop();
          send({ version: data.version, error: e.message });
        }
      };
    },
    { once: true }
  );
}
function canvasPreview(parent, output, stopped) {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 600;
  canvas.setAttribute('aria-label', 'JavaScript output');
  const graphics = canvas.getContext('2d');
  const relay = document.createElement('iframe');
  relay.hidden = true;
  relay.setAttribute('sandbox', 'allow-scripts');
  const { port1: port, port2 } = new MessageChannel();
  relay.onload = () => relay.contentWindow.postMessage('connect', '*', [port2]);
  relay.srcdoc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; worker-src blob:"><script>(${canvasRelay.toString()})()<\/script>`;
  parent.append(canvas, relay);
  const mouse = { x: 0.5, y: 0.5 };
  canvas.onpointermove = (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.x) / r.width;
    mouse.y = (e.clientY - r.y) / r.height;
    if (!playing && ready && !pending) send();
  };
  let playing = false,
    pending = false,
    ready = false,
    watchdog,
    frame,
    time = 0,
    last = 0,
    version = 0;
  function clear() {
    cancelAnimationFrame(frame);
    clearTimeout(watchdog);
    pending = false;
  }
  function stop() {
    clear();
    playing = ready = false;
    version++;
    port.postMessage({ stop: true });
    stopped();
  }
  function send(source) {
    pending = true;
    if (source !== undefined) version++;
    port.postMessage({ source, time, mouse, version });
    watchdog = setTimeout(() => {
      stop();
      output('Execution timed out. Check for a loop.', true);
    }, 2000);
  }
  port.onmessage = ({ data }) => {
    if (data.version !== version) {
      data.image?.close();
      return;
    }
    clear();
    if (data.error) {
      stop();
      output(data.error, true);
      return;
    }
    graphics.drawImage(data.image, 0, 0);
    data.image.close();
    if (Array.isArray(data.messages))
      data.messages.forEach((m) => {
        if (typeof m === 'string') output(m);
      });
    ready = true;
    if (playing)
      frame = requestAnimationFrame((now) => {
        time += Math.max(0, Math.min(now - last, 75)) / 1000;
        last = now;
        send();
      });
  };
  return {
    load(source, run) {
      clear();
      ready = false;
      playing = run;
      time = 0;
      last = performance.now();
      send(source);
    },
    pause() {
      playing = false;
      cancelAnimationFrame(frame);
    },
    resume() {
      playing = true;
      last = performance.now();
      if (!pending) send();
    },
    stop,
    destroy() {
      version++;
      clear();
      port.close();
      relay.remove();
    }
  };
}

const t = cm.tags;
const highlight = cm.HighlightStyle.define([
  { tag: [t.tagName, t.keyword, t.modifier, t.angleBracket, t.bool], color: 'var(--ed-blue)' },
  { tag: [t.attributeName, t.propertyName, t.variableName, t.labelName], color: 'var(--ed-symbol)' },
  {
    tag: [t.function(t.variableName), t.function(t.propertyName), t.className, t.typeName],
    color: 'var(--ed-fn)'
  },
  { tag: [t.string, t.attributeValue, t.color], color: 'var(--ed-string)' },
  { tag: [t.number, t.unit, t.literal], color: 'var(--ed-num)' },
  { tag: t.comment, color: 'var(--ed-comment)' },
  { tag: [t.controlKeyword, t.definitionKeyword], color: 'var(--ed-purple)' }
]);
function editorState(key, file, wrap, update, old) {
  const language = { html: cm.html, css: cm.css, js: cm.javascript }[key]();
  const extensions = [
    language,
    cm.history(),
    cm.lineNumbers(),
    cm.highlightActiveLine(),
    cm.highlightActiveLineGutter(),
    cm.foldGutter(),
    cm.drawSelection(),
    cm.bracketMatching(),
    cm.indentOnInput(),
    cm.closeBrackets(),
    cm.syntaxHighlighting(highlight),
    cm.search({ top: true }),
    cm.highlightSelectionMatches(),
    cm.autocompletion(),
    cm.keymap.of([
      ...cm.closeBracketsKeymap,
      ...cm.completionKeymap,
      { key: 'Tab', run: cm.acceptCompletion },
      cm.indentWithTab,
      ...cm.defaultKeymap,
      ...cm.historyKeymap,
      ...cm.searchKeymap,
      ...cm.foldKeymap
    ]),
    cm.EditorView.contentAttributes.of({
      'aria-label': 'Edit ' + file[0],
      spellcheck: 'false',
      autocapitalize: 'off'
    }),
    cm.EditorView.updateListener.of(update),
    wrap.of([])
  ];
  return old
    ? cm.EditorState.fromJSON(old, { extensions }, { history: cm.historyField })
    : cm.EditorState.create({ doc: file[1], extensions });
}
export function openStudio({ key, host, title, controls, session: s, box, el, button, press, ico }) {
  const files = examples[key],
    js = key === 'js';
  const language = { html: 'HTML', css: 'CSS', js: 'JavaScript' }[key];
  const icons = {
    files: 'M8 3h8l4 4v11H8zM16 3v5h4M4 7v14h12',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
    wrap: 'M3 6h18M3 11h14a4 4 0 0 1 0 8h-4m3-3-3 3 3 3M3 17h5',
    split: 'M3 4h18v16H3zM12 4v16',
    redo: 'M16 4l5 5-5 5m5-5H9a5 5 0 0 0 0 10h4',
    reset: 'M3 3v6h6M3 9a9 9 0 1 1 1 9',
    monitor: 'M2 4h20v13H2zM12 17v4M8 21h8',
    console: 'M4 5l7 7-7 7M12 19h8',
    collapse: 'M3 9h6V3m6 0v6h6M9 21v-6H3m18 0h-6v6'
  };
  function icon(parent, name) {
    const span = el('span', 'ed-icon');
    span.innerHTML = ico(icons[name] ? 'plus' : name);
    if (icons[name]) span.querySelector('path').setAttribute('d', icons[name]);
    parent.append(span);
    return span;
  }
  function tool(parent, label, name, action) {
    const b = button(parent, label, action);
    b.title = label;
    icon(b, name);
    return b;
  }
  function badge(parent) {
    parent.prepend(el('span', 'ed-badge', { html: '<>', css: '#', js: 'JS' }[key]));
  }
  host.dataset.language = key;
  host.tabIndex = -1;
  if (!host.closest('.su-panel').contains(document.activeElement)) host.focus({ preventScroll: true });
  s.index ??= 0;
  s.states ??= [];
  s.offsets ??= [];
  const rail = box(host, 'ed-rail');
  const treeToggle = tool(rail, 'Explorer', 'files', () => {
    s.tree = !treeVisible();
    layout();
  });
  tool(rail, 'Find', 'search', () => {
    if (host.clientWidth < 920) s.tree = false;
    cm.openSearchPanel(view);
    layout();
  });
  const wrapBtn = tool(rail, 'Word wrap', 'wrap', () => {
    s.wrap = !s.wrap;
    applyWrap();
  });
  const splitBtn = tool(rail, 'Show preview', 'split', () => {
    s.hide = !s.hide;
    layout();
  });
  const explorer = box(host, 'ed-explorer');
  box(explorer, 'ed-label', 'Explorer');
  const folder = button(
    explorer,
    'Toggle folder',
    () => {
      listing.hidden = !listing.hidden;
      folder.setAttribute('aria-expanded', String(!listing.hidden));
    },
    'down',
    'Shafaex',
    'ed-folder'
  );
  folder.setAttribute('aria-expanded', 'true');
  const listing = box(explorer, 'ed-files');
  const left = box(host, 'ed-left'),
    tabs = box(left, 'ed-tabs');
  const fileButtons = files.map(([name], i) => {
    const tab = button(tabs, name, () => select(i), '', name, 'ed-tab');
    const file = button(listing, 'Open ' + name, () => select(i), '', name, 'ed-entry');
    badge(tab);
    badge(file);
    return [tab, file];
  });
  const path = box(left, 'ed-path');
  const source = box(left, 'ed-code');
  const gutter = box(host, 'ed-gutter');
  gutter.setAttribute('role', 'separator');
  gutter.setAttribute('aria-label', 'Resize preview');
  gutter.setAttribute('aria-orientation', 'vertical');
  gutter.setAttribute('aria-valuemin', '32');
  gutter.setAttribute('aria-valuemax', '62');
  gutter.tabIndex = 0;
  const right = box(host, 'ed-right'),
    bar = box(right, 'ed-preview-bar');
  icon(bar, 'monitor');
  box(bar, 'ed-preview-title', 'Preview');
  let runButton,
    consoleBtn,
    runner,
    running = false,
    loaded = false,
    pending,
    expanded = false;
  const preview = box(right, 'ed-preview');
  const terminal = box(right, 'ed-terminal');
  const messages = box(terminal, 'ed-messages');
  terminal.hidden = true;
  function log(message, error = false) {
    const row = box(messages, error ? 'ed-error' : '', message);
    if (error) {
      toggleConsole(true);
      row.setAttribute('role', 'alert');
    }
    if (messages.childElementCount > 30) messages.firstChild.remove();
    messages.scrollTop = messages.scrollHeight;
  }
  function toggleConsole(open) {
    terminal.hidden = !open;
    press(consoleBtn, open);
  }
  function changeRun(on) {
    running = on;
    const action = on ? 'Pause' : 'Run';
    runButton.replaceChildren();
    icon(runButton, on ? 'pause' : 'play');
    runButton.append(action);
    runButton.setAttribute('aria-label', action);
    runButton.title = on ? 'Pause' : 'Run (Cmd/Ctrl + Enter)';
  }
  let frame;
  if (js) {
    runButton = button(
      bar,
      'Run',
      () => {
        if (running) {
          runner.pause();
          changeRun(false);
        } else if (!loaded) play(true);
        else {
          runner.resume();
          changeRun(true);
        }
      },
      '',
      '',
      'ed-run'
    );
    consoleBtn = tool(bar, 'Console', 'console', () => toggleConsole(terminal.hidden));
    tool(terminal, 'Clear console', 'close', () => {
      messages.replaceChildren();
      toggleConsole(false);
    });
    runner = canvasPreview(preview, log, () => {
      loaded = false;
      changeRun(false);
    });
  } else {
    frame = el('iframe');
    frame.title = language + ' preview';
    frame.setAttribute('sandbox', '');
    preview.append(frame);
  }
  tool(bar, 'Refresh preview', 'reset', () => render());
  const expand = tool(bar, 'Expand preview', 'fit', () => focusPreview(!expanded));
  const status = box(host, 'ed-status');
  icon(status, 'branch');
  box(status, 'ed-project', 'Shafaex');
  const mode = box(status, 'ed-mode');
  const position = box(status, 'ed-position');
  box(status, 'ed-spacing', 'Spaces: 2');
  box(status, 'ed-encoding', 'UTF-8');
  box(status, 'ed-lang', language);
  const undo = tool(controls, 'Undo', 'undo', () => {
    cm.undo(view);
    view.focus();
  });
  const redo = tool(controls, 'Redo', 'redo', () => {
    cm.redo(view);
    view.focus();
  });
  const reset = button(
    controls,
    'Reset',
    () => {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: files[s.index][1] },
        selection: { anchor: 0 }
      });
      view.scrollDOM.scrollTo(0, 0);
      render();
      view.focus();
    },
    '',
    'Reset',
    'ed-reset'
  );
  reset.title = 'Reset current file';
  const wrap = new cm.Compartment();
  function state(i) {
    // Reuse the history and selection, but bind listeners to this window instance.
    const old = s.states[i];
    return editorState(key, files[i], wrap, update, old);
  }
  function update(u) {
    if (u.docChanged) {
      clearTimeout(pending);
      if (js) {
        runner.stop();
        toggleConsole(false);
        mode.textContent = 'Run to preview';
        if (u.state.doc.toString() === files[s.index][1]) pending = setTimeout(render, 120);
      } else pending = setTimeout(render, 120);
    }
    if (u.docChanged || u.selectionSet) info();
  }
  if (js)
    host.addEventListener(
      'keydown',
      (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          s.hide = false;
          layout();
          play(true);
        }
      },
      true
    );
  const view = new cm.EditorView({ parent: source, state: state(s.index) });
  // Close editor overlays before the desktop shell handles Escape.
  host.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && e.defaultPrevented) e.stopPropagation();
  });
  function info() {
    const doc = view.state.doc,
      head = view.state.selection.main.head,
      line = doc.lineAt(head);
    position.textContent = 'Ln ' + line.number + ', Col ' + (head - line.from + 1);
    undo.disabled = !cm.undoDepth(view.state);
    redo.disabled = !cm.redoDepth(view.state);
    const dirty = doc.length !== files[s.index][1].length || doc.toString() !== files[s.index][1];
    for (const b of fileButtons[s.index]) b.classList.toggle('ed-modified', dirty);
  }
  function play(run) {
    clearTimeout(pending);
    messages.replaceChildren();
    toggleConsole(view.state.doc.toString().includes('console.log'));
    loaded = true;
    changeRun(run);
    mode.textContent = 'Canvas';
    runner.load(view.state.doc.toString(), run);
  }
  function render() {
    clearTimeout(pending);
    if (js) {
      play(false);
      return;
    }
    renderDocument(frame, key, s.index, view.state.doc.toString());
    mode.textContent = 'Live preview';
  }
  function applyWrap() {
    press(wrapBtn, !!s.wrap);
    view.dispatch({ effects: wrap.reconfigure(s.wrap ? cm.EditorView.lineWrapping : []) });
  }
  function remember() {
    s.states[s.index] = view.state.toJSON({ history: cm.historyField });
    s.offsets[s.index] = [view.scrollDOM.scrollLeft, view.scrollDOM.scrollTop];
  }
  function select(i) {
    if (host.clientWidth < 920) {
      s.tree = false;
      layout();
    }
    if (i === s.index) {
      view.focus();
      return;
    }
    remember();
    s.index = i;
    view.setState(state(i));
    show();
    view.focus();
  }
  function show() {
    const name = files[s.index][0];
    title.lastChild.textContent = name + ' - Studio';
    fileButtons.forEach((pair, i) =>
      pair.forEach((b) => {
        press(b, i === s.index);
        b.classList.toggle('ed-modified', !!s.states[i] && s.states[i].doc !== files[i][1]);
      })
    );
    path.replaceChildren('Shafaex', el('span', '', '›'), el('span', '', name));
    applyWrap();
    info();
    view.scrollDOM.scrollTo(...(s.offsets[s.index] || [0, 0]));
    if (js && view.state.doc.toString() !== files[s.index][1]) {
      runner.stop();
      mode.textContent = 'Run to preview';
      messages.replaceChildren();
      preview.querySelector('canvas').getContext('2d').clearRect(0, 0, 800, 600);
      log('Run to preview this file.');
      toggleConsole(true);
    } else render();
  }
  const treeVisible = () => s.tree ?? host.clientWidth >= 920;
  left.addEventListener('pointerdown', () => {
    if (!explorer.hidden && host.clientWidth < 920) {
      s.tree = false;
      layout();
    }
  });
  function layout() {
    explorer.hidden = !treeVisible() || expanded;
    rail.hidden = left.hidden = expanded;
    gutter.hidden = expanded || !!s.hide;
    right.hidden = !!s.hide && !expanded;
    host.classList.toggle('ed-focus', expanded);
    press(treeToggle, !explorer.hidden);
    press(splitBtn, !s.hide);
    undo.hidden = redo.hidden = reset.hidden = expanded;
    if (s.hide && running) {
      runner.pause();
      changeRun(false);
    }
    const percentage = Math.max(32, Math.min(62, s.percent ?? 46));
    host.style.setProperty('--preview', percentage + '%');
    gutter.setAttribute('aria-valuenow', Math.round(percentage));
  }
  function focusPreview(on) {
    expanded = on;
    layout();
    expand.replaceChildren();
    icon(expand, on ? 'collapse' : 'fit');
    expand.title = on ? 'Restore editor' : 'Expand preview';
    expand.setAttribute('aria-label', expand.title);
    expand.focus({ preventScroll: true });
  }
  function resize(n) {
    s.percent = Math.max(32, Math.min(62, n));
    layout();
  }
  gutter.onpointerdown = (e) => {
    if (e.button === 0) gutter.setPointerCapture(e.pointerId);
  };
  gutter.onpointermove = (e) => {
    if (gutter.hasPointerCapture(e.pointerId))
      resize(((host.getBoundingClientRect().right - e.clientX) * 100) / host.clientWidth);
  };
  gutter.ondblclick = () => resize(46);
  gutter.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      resize((s.percent ?? 46) + (e.key === 'ArrowLeft' ? 3 : -3));
    }
  };
  let lastCompact = host.clientWidth < 920;
  const observer = new ResizeObserver(() => {
    const nowCompact = host.clientWidth < 920;
    if (nowCompact !== lastCompact) {
      lastCompact = nowCompact;
      layout();
    }
  });
  observer.observe(host);
  layout();
  show();
  return {
    escape() {
      if (expanded) {
        focusPreview(false);
        return true;
      }
      if (cm.closeSearchPanel(view)) {
        view.focus();
        return true;
      }
      return false;
    },
    destroy() {
      clearTimeout(pending);
      observer.disconnect();
      runner?.destroy();
      remember();
      view.destroy();
    }
  };
}
