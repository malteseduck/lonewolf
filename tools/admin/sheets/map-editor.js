/* The map editor (docs/reference/map-upscale.md): the map steps for one book, mounted by the dashboard into a
   shadow root of its own inside the Map step (ADR 0021), so its styles and ids stay apart from the dashboard's.
   The dashboard picks the book and is told when the book's files change. Keys and a pasted picture are the
   editor's only while it was the last thing touched, or holds the focus, as when it was a page in a frame. */
import '../../map-touch.js';  // window.MapTouch: the touch screen (one finger the mouse, two to pinch)
import { keyScope } from './mount.js';

const MARKUP = `<header id="rail"><div id="steps"></div><span id="job"></span></header>
<section id="panel" hidden></section>
<div id="dropmark"></div>
<div id="app">
  <aside id="left">
    <div class="bar">
      <b id="title">Labels</b> <span id="dirty">&#9679; unsaved</span>
    </div>
    <div class="bar">
      <select id="bg" title="Background image"></select>
      <button id="fit" title="Fit the map to the window (F)">Fit</button>
      <button id="zin" title="Zoom in (+)">+</button>
      <button id="zout" title="Zoom out (-)">&minus;</button>
    </div>
    <div class="bar">
      <select id="cmp" title="Compare: this picture right of the divider (drag it), or the whole map while C is held. A round's map-check-n/aligned.png lines up with the scan exactly; Gemini's own file only roughly"></select>
      <button id="cmpswap" title="Swap the two pictures">Swap</button>
    </div>
    <div class="bar">
      <input id="filter" type="text" placeholder="Filter (text, where, number)">
    </div>
    <div class="bar">
      <label id="retypeallrow" title="Tick or untick retype on every label, filtered out or not. A dash: some are ticked, some not"><input type="checkbox" id="retypeall"> Retype all</label>
    </div>
    <div id="list"></div>
  </aside>
  <div id="main">
    <canvas id="cv"></canvas>
    <button id="trayl" class="tray" title="Hide the labels tray ([)">&#8249;</button>
    <button id="trayr" class="tray" title="Hide the tools tray (])">&#8250;</button>
    <div id="status"></div>
    <div id="msg"></div>
  </div>
  <aside id="right">
    <div class="bar">
      <button id="save" class="primary" title="Ctrl+S">Save</button>
      <button id="undo" title="Ctrl+Z">Undo</button>
      <button id="redo" title="Ctrl+Y">Redo</button>
      <button id="prev" class="on" title="Preview place-name lettering (P). Approximate: map_letter.py measures the scan's ink, which this cannot.">Preview</button>
    </div>
    <div class="bar">
      <button id="add" title="Draw a new box (N)">New box</button>
      <button id="clearreset" title="Untick reset on every label: do this before checking a new Gemini round">Clear reset</button>
      <button id="merge" title="Merge another label into the selected one (M, then click it; or Shift+click it): one name printed over two lines">Merge</button>
      <button id="del" title="Delete the selected label (Delete)">Delete</button>
      <button id="ebox" title="Edit the erase box, not the type (E): what is erased from the scan and where it is measured">Erase box</button>
    </div>
    <h3 id="ftitle">No label selected</h3>
    <div id="form"></div>
    <ul class="hint">
      <li>Wheel, pinch or <kbd>+</kbd> <kbd>-</kbd>: zoom</li>
      <li>Drag empty map, two fingers or hold <kbd>Space</kbd>: pan</li>
      <li>Drag a frame: move; handles: resize; round handle: turn</li>
      <li><kbd>M</kbd> or <kbd>Shift</kbd>+click: merge into the selected label</li>
      <li><kbd>E</kbd>: edit the erase box (what is erased and measured)</li>
      <li><kbd>K</kbd>: add a keep box inside it (dashed green), left by Erase</li>
      <li>Arrows: nudge 1 px, with <kbd>Shift</kbd> 10</li>
      <li><kbd>[</kbd> <kbd>]</kbd>: slide the trays out or in</li>
      <li>Empty fields are removed on save</li>
    </ul>
  </aside>
</div>
<dialog id="view"><div class="vbar"><span id="viewt"></span><button id="viewx">Close</button></div><div class="vbox"><img id="viewi" alt=""></div></dialog>
<dialog id="ask"><div id="askt"></div><div class="row"><button value="" id="askno">Cancel</button><button class="primary" id="askok">OK</button></div></dialog>
`;

// @font-face does not reach into a shadow root: the lettering's font is the document's
let cabin = null;
function addCabin() {
  cabin ||= new FontFace('CabinEd', 'url(/tools/fonts/Cabin.ttf)', { weight: '400 700' }).load()
    .then(f => { document.fonts.add(f); }).catch(() => { cabin = null; });
  return cabin;
}

/**
 * Mount the editor in `host` (an empty element; its shadow root is made here).
 * opts: { book, step, changed() }. Returns { dirty(), where(), owns(keyEvent), unmount() }.
 */
export async function mount(host, opts = {}) {
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const abort = new AbortController(), signal = abort.signal;
  const on = (target, type, fn, o = {}) => target.addEventListener(type, fn, { ...o, signal });
  const sheetCss = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./map-editor.css', import.meta.url).href });
  const styled = new Promise(res => { sheetCss.onload = sheetCss.onerror = res; });
  root.replaceChildren(sheetCss);
  root.append(document.createRange().createContextualFragment(MARKUP));
  const keys = keyScope(host, signal);
  const shown = () => host.isConnected && host.getClientRects().length > 0;
  await Promise.all([styled, addCabin()]);

  const $ = id => root.getElementById(id);
  const book = opts.book || '';
  const dir = `/data/projectaon/${book}/`;
  // Book 1's lettered input and round 8, shown to Gemini as a before and after (owner, 2026-11-07, ADR 0004)
  const EXAMPLE_BOOK = '01fftd';
  const EXAMPLE = [['Example before', 'work/map-2k-lettered.jpg'], ['Example after', 'work/map-gemini-8-light.jpg']];  // JPEGs, not the 4 MB PNG; round 8 lightened when a prompt is written (map_example.py)
  // the steps' files are in work/; the scan and the finished map stay beside book.js, which names the map
  // a round's prompt is committed beside the label list (maps/<book>/rounds/), the rest is the book's
  const at = name => (/^prompt-\d+\.txt$/.test(name) ? `/maps/${encodeURIComponent(book)}/rounds/`
    : name === 'map.png' || name === 'map-4k.webp' ? dir : dir + 'work/') + name;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let base = { w: 0, h: 0 };  // the frame the boxes are in (map-2k.png's size); every background is drawn into it

  let labels = [];            // the working list (objects as loaded; unknown fields kept)
  let savedJson = '';
  let sel = -1;
  let img = null;
  let img2 = null, split = 0.5, peek = false;  // the compare picture, the divider (share of the canvas width), C held
  let view = { x: 0, y: 0, s: 1 };   // screen = map * s + (x, y)
  let undoStack = [], redoStack = [];
  let mode = null;            // 'draw' while waiting for a new box drag, 'merge' for the label to merge in
  let drag = null;
  let spaceDown = false;
  let preview = true;
  let hover = null;
  let hideAll = false;  // H held: boxes and preview off, to see the map underneath
  let eraseMode = false; // E: handles act on the erase box, not the type's frame
  let finishAll = false;  // Finish's "Set every place name again": off on every load (ADR 0004)
  let names = {};  // work/map-names.json (Check names), by wording: {status, suggest, unknown}

  const cv = $('cv'), ctx = cv.getContext('2d');
  const snap = () => JSON.stringify(labels);

  function msg(t, ms = 2500) {
    const m = $('msg'); m.textContent = t; m.style.display = 'block';
    clearTimeout(msg.t); msg.t = setTimeout(() => m.style.display = 'none', ms);
  }
  function dirty() { $('dirty').style.display = snap() !== savedJson ? 'inline' : 'none'; }

  // ---------- undo ----------
  function push() { undoStack.push(snap()); if (undoStack.length > 200) undoStack.shift(); redoStack = []; }
  function restore(s) {
    labels = JSON.parse(s);
    if (sel >= labels.length) sel = labels.length - 1;
    refresh();
  }
  function undo() { if (!undoStack.length) return; redoStack.push(snap()); restore(undoStack.pop()); }
  function redo() { if (!redoStack.length) return; undoStack.push(snap()); restore(redoStack.pop()); }

  // ---------- loading ----------
  async function exists(url) {
    try { const r = await fetch(url, { method: 'HEAD' }); return r.ok; } catch (e) { return false; }
  }
  function loadImage(url) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im); im.onerror = () => rej(new Error('Could not load ' + url));
      im.src = url;
    });
  }
  async function loadImg(name) {
    if (!name) { img = null; return; }
    try { img = await loadImage(at(name) + '?' + Date.now()); } catch (e) { img = null; msg('Could not load ' + name); }
  }
  const imgDims = (im = img) => { const w = base.w || im.width; return [w, im.height * w / im.width]; };
  async function loadNames() {
    const f = S.files['map-names.json'];
    if (!f) { names = {}; loadNames.key = null; return; }
    if (loadNames.key === f.mtime) return;
    try {
      const j = await (await fetch(at('map-names.json') + '?v=' + f.mtime, { cache: 'no-store' })).json();
      names = Object.fromEntries(j.labels.map(e => [e.wording ?? e.text, e])); loadNames.key = f.mtime;
    } catch (e) { names = {}; }
  }
  const wording = l => (l.lines && l.lines.length ? l.lines.join(' ') : l.text) || '';
  // Check names' finding for a label, while its wording is the one checked and not marked right since
  const nameCheck = l => { const e = names[wording(l)]; return e && l.named !== wording(l) ? e : null; };
  const flagged = l => { const e = nameCheck(l); return e && (e.status === 'near' || e.status === 'unknown') ? e : null; };
  function nameMark(l) {
    const e = flagged(l); if (!e) return null;
    const m = document.createElement('span'); m.className = 'nm ' + e.status; m.textContent = e.status === 'near' ? '?' : '✗';
    m.title = e.status === 'near' ? 'Check names: not in the books; did you mean ' + e.suggest[0] + '?' : 'Check names: not in the books, nothing close';
    return m;
  }
  async function setBase() {  // the labels' frame: map-2k.png, or the original while there is no 2k yet
    const name = S.files['map-2k.png'] ? 'map-2k.png' : S.files['map.png'] ? 'map.png' : null;
    if (!name) { base = { w: 0, h: 0 }; return; }
    const key = name + (S.files[name].mtime);
    if (setBase.key === key) return;
    try { const im = await loadImage(at(name) + '?v=' + S.files[name].mtime); base = { w: im.width, h: im.height }; setBase.key = key; } catch (e) {}
  }
  async function loadLabels() {
    const r = await fetch(`/api/maplabels/${encodeURIComponent(book)}`, { cache: 'no-store' });
    if (!r.ok) { labels = []; savedJson = snap(); sel = -1; return false; }
    labels = await r.json();
    labels.forEach(l => delete l.ok);  // the old per-label tick, replaced by step 3's button; dropped on the next save
    savedJson = snap();
    // a placement with a missing number (a frame sized while it had no width) would stop map_letter.py: drop it, unsaved
    loadLabels.broken = labels.flatMap((l, i) => l.set && ![...(l.set.at || [NaN]).slice(0, 2), l.set.size, l.set.angle].every(v => Number.isFinite(v)) && delete l.set ? [i] : []);
    if (sel >= labels.length) sel = -1;
    return true;
  }
  async function init() {
    if (!book) { savedJson = snap(); msg('No book given', 8000); return; }
    $('title').textContent = 'Labels, ' + book;
    const have = await loadLabels();
    if (!have) msg('No label list for ' + book + ' yet: step 2 drafts one', 8000);
    await refreshState();
    try { await bookFont(); await document.fonts.load(`${FONT} 40px ${FONT.split(' ')[1]}`); } catch (e) {}
    const first = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find(n => status(n) !== 'done') || 10;
    await openStep(Number(opts.step) || first);
    fit(); refresh();
    resumeAgy();
    const broken = loadLabels.broken || [];
    if (broken.length) {  // show which, selected and centred
      select(broken[0], true);
      msg(`Broken hand placement set back to measured: ${broken.map(i => `"${labels[i].text}"`).join(', ')}. Place it again, then save.`, 15000);
    }
  }
  $('bg').onchange = async () => { await loadImg($('bg').value); draw(); };
  $('cmp').onchange = async () => { await loadCmp(); draw(); };
  $('cmpswap').onclick = async () => {
    const a = $('bg').value, b = $('cmp').value;
    if (!b) return;
    $('bg').value = b; $('cmp').value = a; [img, img2] = [img2, img]; draw();
  };
  async function loadCmp() {
    const name = $('cmp').value;
    if (!name) { img2 = null; return; }
    try { img2 = await loadImage(at(name) + '?' + Date.now()); } catch (e) { img2 = null; msg('Could not load ' + name); }
  }  // keeps the zoom: only Fit resets it

  // ---------- view ----------
  function resize() {
    const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1;
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    draw();
  }
  function fit() {
    const r = cv.getBoundingClientRect();
    if (!img || !r.width) return;
    const [W, H] = imgDims();
    view.s = Math.min(r.width / W, r.height / H);
    view.x = (r.width - W * view.s) / 2; view.y = (r.height - H * view.s) / 2;
    draw();
  }
  $('fit').onclick = fit;
  function zoomBy(f) {  // about the canvas's centre
    const r = cv.getBoundingClientRect();
    view = MapTouch.zoomAt(view, r.width / 2, r.height / 2, f); draw();
  }
  $('zin').onclick = () => zoomBy(1.5);
  $('zout').onclick = () => zoomBy(1 / 1.5);
  const toMap = (sx, sy) => [(sx - view.x) / view.s, (sy - view.y) / view.s];
  function centreOn(i) {
    const l = labels[i], r = cv.getBoundingClientRect();
    const cx = (l.box[0] + l.box[2]) / 2, cy = (l.box[1] + l.box[3]) / 2;
    const w = l.box[2] - l.box[0], h = l.box[3] - l.box[1];
    const s = Math.max(view.s, Math.min(r.width / (w * 3), r.height / (h * 3), 4));
    view.s = s; view.x = r.width / 2 - cx * s; view.y = r.height / 2 - cy * s;
  }
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
    const [mx, my] = toMap(sx, sy);
    const f = Math.exp(-e.deltaY * 0.0015);
    view.s = Math.max(0.05, Math.min(30, view.s * f));
    view.x = sx - mx * view.s; view.y = sy - my * view.s;
    draw();
  }, { passive: false });

  // ---------- geometry ----------
  // A lettered name has two shapes: its box (what map_erase.py erases and Measure reads) and its frame,
  // the new type's own outline, turned to its reading angle. Moving or sizing the frame stores "set".
  const hasFrame = l => !!((l.retype || l.fix) && !l.spread);
  const onFrame = l => hasFrame(l) && !eraseMode;
  const toLocal = (f, x, y) => {
    const dx = x - f.c[0], dy = y - f.c[1], ca = Math.cos(f.a), sa = Math.sin(f.a);
    return [dx * ca + dy * sa, -dx * sa + dy * ca];
  };
  const toWorld = (f, u, v) => {
    const ca = Math.cos(f.a), sa = Math.sin(f.a);
    return [f.c[0] + u * ca - v * sa, f.c[1] + u * sa + v * ca];
  };
  function frameHandles(f) {
    const W = f.w / 2, H = f.h / 2;
    return [['nw', -W, -H], ['n', 0, -H], ['ne', W, -H], ['e', W, 0], ['se', W, H], ['s', 0, H], ['sw', -W, H], ['w', -W, 0]]
      .map(([n, u, v]) => [n, ...toWorld(f, u, v)]);
  }
  const frameRot = f => toWorld(f, f.w / 2 + 26 / view.s, 0);
  function inFrame(f, x, y) { const [u, v] = toLocal(f, x, y); return Math.abs(u) <= f.w / 2 && Math.abs(v) <= f.h / 2; }
  function ensureSet(l) {  // the frame as it stands becomes the label's own placement
    if (l.set) return;
    const f = frameOf(l);
    l.set = { at: [r1(f.c[0]), r1(f.c[1])], size: r1(f.size), angle: r1(f.a * 180 / Math.PI) };
    delete l.nudge; delete l.height; delete l.angle;
  }
  const r1 = v => Math.round(v * 10) / 10;
  function boxHandles(b) {
    const [x0, y0, x1, y1] = b, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    return [
      ['nw', x0, y0], ['n', mx, y0], ['ne', x1, y0], ['e', x1, my],
      ['se', x1, y1], ['s', mx, y1], ['sw', x0, y1], ['w', x0, my],
    ];
  }
  // a keep box is [x0, y0, x1, y1] or, turned round its centre, [x0, y0, x1, y1, degrees clockwise]
  const keepFrame = k => ({ c: [(k[0] + k[2]) / 2, (k[1] + k[3]) / 2], w: k[2] - k[0], h: k[3] - k[1], a: (k[4] || 0) * Math.PI / 180 });
  function keepOf(f, deg) {
    const k = [f.c[0] - f.w / 2, f.c[1] - f.h / 2, f.c[0] + f.w / 2, f.c[1] + f.h / 2].map(Math.round);
    return deg ? [...k, deg] : k;
  }
  const HS = 6; // handle half-size, screen px
  function hit(sx, sy) {
    const near = (x, y, r) => Math.hypot(x * view.s + view.x - sx, y * view.s + view.y - sy) <= r;
    const nearSq = (x, y) => Math.abs(x * view.s + view.x - sx) <= HS + 2 && Math.abs(y * view.s + view.y - sy) <= HS + 2;
    if (sel >= 0 && labels[sel]) {
      const l = labels[sel];
      if (onFrame(l)) {
        const f = frameOf(l), [rx, ry] = frameRot(f);
        if (near(rx, ry, 9)) return { kind: 'rot' };
        for (const [n, x, y] of frameHandles(f)) if (nearSq(x, y)) return { kind: 'fsize', n };
      } else for (const [n, x, y] of boxHandles(l.box)) if (nearSq(x, y)) return { kind: 'size', n };
    }
    const [mx, my] = toMap(sx, sy);
    if (sel >= 0 && labels[sel] && labels[sel].keep && !onFrame(labels[sel])) {  // keep boxes lie inside the label's box: they win
      const ks = labels[sel].keep;
      for (let k = 0; k < ks.length; k++) {
        const f = keepFrame(ks[k]), [rx, ry] = frameRot(f);
        if (near(rx, ry, 9)) return { kind: 'krot', k };
        for (const [n, x, y] of frameHandles(f)) if (nearSq(x, y)) return { kind: 'ksize', k, n };
      }
      for (let k = 0; k < ks.length; k++) if (inFrame(keepFrame(ks[k]), mx, my)) return { kind: 'kmove', k };
    }
    let best = -1, area = Infinity;
    labels.forEach((l, i) => {
      if (!visible(i)) return;
      const [x0, y0, x1, y1] = l.box;
      let a = Infinity;
      if (mx >= x0 && mx <= x1 && my >= y0 && my <= y1) a = (x1 - x0) * (y1 - y0);
      if (onFrame(l)) { const f = frameOf(l); if (inFrame(f, mx, my)) a = Math.min(a, f.w * f.h); }
      if (a < area) { area = a; best = i; }
    });
    return best >= 0 ? { kind: 'box', i: best } : { kind: 'none' };
  }

  // ---------- drawing ----------
  // The preview follows map_letter.py's letter() and render(): the ink measure (map_measure.py writes
  // it as "ink") gives centre, angle, length and thickness, and its "fit" where map_fit.py lays the
  // type over the scan's letters; the hand fields override as there.
  const FILL = 0.92, TRACK = 0.05, BOLD = 0.025, SCALE = 1.3, SMALL = 30;
  function stale(l) { return l.ink && l.ink.box.some((v, j) => v !== l.box[j]); }
  function flip(a, where) {  // map_letter.py geometry(): "upwards"/"downwards" pick the reading direction
    let dx = Math.cos(a), dy = Math.sin(a);
    if (/upwards/.test(where)) { if (dy > 0) { dx = -dx; dy = -dy; } }
    else if (/downwards/.test(where)) { if (dy < 0) { dx = -dx; dy = -dy; } }
    else if (dx < 0) { dx = -dx; dy = -dy; }
    return Math.atan2(dy, dx);
  }
  function letterGeom(l) {
    const [x0, y0, x1, y1] = l.box, w = x1 - x0, h = y1 - y0;
    let at, ang, length, thick;
    if (l.ink) {  // a box moved since measuring carries the measured text with it, until Measure runs again
      const b = l.ink.box, dx = (x0 + x1 - b[0] - b[2]) / 2, dy = (y0 + y1 - b[1] - b[3]) / 2;
      at = [l.ink.at[0] + dx, l.ink.at[1] + dy]; ang = l.ink.angle * Math.PI / 180; length = l.ink.length; thick = l.ink.thick;
    }
    else {  // not measured yet: a guess from the box
      at = [(x0 + x1) / 2, (y0 + y1) / 2];
      ang = typeof l.slant === 'number' ? l.slant * Math.PI / 180 : h > w * 1.6 ? -Math.PI / 2 : 0;  // OCR's slant when drafted
      const horiz = Math.abs(Math.cos(ang)) >= 0.5;
      length = (horiz ? w : h) * FILL; thick = (horiz ? h : w) * 0.8;
    }
    if (typeof l.angle === 'number') ang = flip(l.angle * Math.PI / 180, l.where || '');  // the ink's length along it is kept: approximate
    const n = l.nudge || [0, 0];
    const centre = [at[0] + n[0], at[1] + n[1]];
    const stacked = !!(l.lines && l.lines.length);
    if (stacked) { ang = (l.angle || 0) * Math.PI / 180; length = w / FILL * 0.95; thick = h; }
    if (l.height) { thick = l.height / 1.25; if (!l.spread) length = 1e6; }
    return { centre, ang, length, thick, stacked };
  }
  // The lettering's font: the one in tools/fonts that maps/<book>/font.txt names (ADR 0004), else
  // Cabin SemiBold, as serve.py's _fonts() passes to map_letter.py. FONT is "<weight> <family>".
  let FONT = '600 CabinEd';
  async function bookFont() {
    const r = await fetch(`/maps/${encodeURIComponent(book)}/font.txt`, { cache: 'no-store' });
    if (!r.ok) return;
    const name = (await r.text()).split('\n')[0].trim().split('|')[0];
    if (!/^[\w.-]+\.(ttf|otf)$/.test(name)) return;
    const f = new FontFace('BookEd', `url(/tools/fonts/${name})`);
    document.fonts.add(await f.load());
    FONT = '400 BookEd';
  }
  function block(lines, size) {  // render()'s block(): longest line, block height, line height
    const [weight, family] = FONT.split(' ');
    ctx.font = `${weight} ${size}px ${family}, sans-serif`;
    ctx.letterSpacing = '0px';
    const m = lines.map(t => ctx.measureText(t));
    const asc = m[0].fontBoundingBoxAscent, own = asc + m[0].fontBoundingBoxDescent;
    const wid = Math.max(...m.map((x, i) => x.actualBoundingBoxLeft + x.actualBoundingBoxRight + TRACK * size * (lines[i].length - 1)));
    return { m, asc, own, wid, top: asc - m[0].actualBoundingBoxAscent, bot: asc + m[m.length - 1].actualBoundingBoxDescent };
  }
  function natural(lines, length, thick, leading) {  // fit_size(): the type size fitted to the ink
    const b0 = block(lines, 100), lh0 = b0.own * leading;
    const h0 = lh0 * (lines.length - 1) + (b0.bot - b0.top);
    return 100 * Math.min(length * FILL / b0.wid, thick * 1.25 / h0);
  }
  function fitSize(lines, length, thick, boost, leading) {  // render()'s type size from the ink
    if (boost == null) boost = thick < SMALL ? SCALE : 1;
    return Math.max(Math.floor(natural(lines, length, thick, leading) * boost), 6);
  }
  function typeOf(l) {  // what gets set: lines, type size, centre, reading angle (radians)
    const lines = l.lines && l.lines.length ? l.lines : [l.text || ' '], leading = l.leading || 1;
    if (l.set) return { lines, leading, size: l.set.size, centre: l.set.at, ang: l.set.angle * Math.PI / 180 };
    const g = letterGeom(l);
    const f = l.ink && l.ink.fit;
    if (f && !l.height && !l.spread) {  // letter(): fitted over the scan's letters (map_fit.py), moved with its box, then nudged
      const b = l.ink.box, n = l.nudge || [0, 0];
      const dx = (l.box[0] + l.box[2] - b[0] - b[2]) / 2 + n[0], dy = (l.box[1] + l.box[3] - b[1] - b[3]) / 2 + n[1];
      const ang = typeof l.angle === 'number' && !g.stacked ? g.ang : f.angle * Math.PI / 180;  // an angle given since
      return { lines, leading, size: Math.max(f.size, 6), centre: [f.at[0] + dx, f.at[1] + dy], ang };
    }
    return { lines, leading, size: fitSize(lines, g.length, g.thick, g.stacked || !l.height ? 1 : null, leading), centre: g.centre, ang: g.ang };
  }
  function frameOf(l) {  // the type's outline: longest line by the lines' height, as place() centres it
    const t = typeOf(l), b = block(t.lines, Math.max(t.size, 1)), lh = b.own * t.leading;
    return { c: t.centre, a: t.ang, size: t.size, w: b.wid, h: lh * (t.lines.length - 1) + b.own };
  }
  function setText(lines, centre, ang, size, leading) {
    size = Math.max(size, 6);
    const b = block(lines, size), lh = b.own * leading;
    ctx.save();
    ctx.translate(centre[0], centre[1]); ctx.rotate(ang);
    ctx.letterSpacing = (TRACK * size) + 'px';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = ctx.strokeStyle = 'rgba(38,30,24,.92)';
    ctx.lineWidth = 2 * Math.max(1, Math.round(size * BOLD)); ctx.lineJoin = 'round';
    const top = -(lh * (lines.length - 1) + b.own) / 2;
    lines.forEach((t, i) => {
      const x = b.m[i], tw = x.actualBoundingBoxLeft + x.actualBoundingBoxRight + TRACK * size * (t.length - 1);
      const px = -tw / 2 + x.actualBoundingBoxLeft, py = top + i * lh + b.asc;
      ctx.strokeText(t, px, py); ctx.fillText(t, px, py);
    });
    ctx.restore();
  }
  function drawText(l) {
    if (l.spread) {  // the scale's numbers, each on its own, end to end of the box (map_letter.py)
      const words = l.text.split(/\s+/);
      const [x0, y0, x1, y1] = l.box, ang = (l.angle || 0) * Math.PI / 180, c = Math.cos(ang), s = Math.sin(ang);
      const span = Math.abs((x1 - x0) * c) + Math.abs((y1 - y0) * s);
      const height = l.height || 0.45 * (Math.abs((x1 - x0) * s) + Math.abs((y1 - y0) * c));  // SCALE_HEIGHT
      const sizes = words.map(w => fitSize([w], 1e6, height / 1.25, null, 1));
      const wid = words.map((w, i) => block([w], sizes[i]).wid);
      const first = -span / 2 + (wid[0] || 0) / 2, last = span / 2 - (wid[wid.length - 1] || 0) / 2;
      words.forEach((w, i) => {
        const o = words.length === 1 ? (first + last) / 2 : first + (last - first) * i / (words.length - 1);
        setText([w], [(x0 + x1) / 2 + c * o, (y0 + y1) / 2 + s * o], ang, sizes[i], 1);
      });
    } else { const t = typeOf(l); setText(t.lines, t.centre, t.ang, t.size, t.leading); }
    if ((!l.set || l.spread) && (stale(l) || !l.ink || l.ink.from_box)) {  // a box moved since measuring, never measured, or measured from the box: the preview is a guess
      ctx.save(); ctx.setLineDash([4 / view.s, 4 / view.s]); ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 1.5 / view.s;
      ctx.strokeRect(l.box[0] - 3, l.box[1] - 3, l.box[2] - l.box[0] + 6, l.box[3] - l.box[1] + 6); ctx.restore();
    }
  }
  function visible(i) {
    const q = $('filter').value.trim().toLowerCase();
    if (!q) return true;
    const l = labels[i];
    return String(i).startsWith(q) || (l.text || '').toLowerCase().includes(q) || (l.where || '').toLowerCase().includes(q);
  }
  function draw() {
    const d = devicePixelRatio || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#17100b'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(d * view.s, 0, 0, d * view.s, d * view.x, d * view.y);
    const paint = im => { const [W, H] = imgDims(im); ctx.imageSmoothingEnabled = view.s * W / im.width < 3; ctx.drawImage(im, 0, 0, W, H); };
    if (img && !(img2 && peek)) paint(img);
    if (img2) {
      const cw = cv.width / d, x0 = peek ? -1e9 : (split * cw - view.x) / view.s;
      ctx.save(); ctx.beginPath(); ctx.rect(x0, -1e9, 2e9, 2e9); ctx.clip(); paint(img2); ctx.restore();
      drawDivider();
    }
    if (hideAll) { $('status').textContent = `${Math.round(view.s * 100)}%  (H held: boxes hidden)`; return; }
    if (preview) labels.forEach((l, i) => { if ((l.retype || l.fix) && visible(i)) drawText(l); });
    const lw = 1.5 / view.s;
    labels.forEach((l, i) => {
      if (!visible(i) || i === sel) return;
      ctx.strokeStyle = l.found ? '#c58bff' : l.retype ? '#ffb347' : '#5fb0ff';
      ctx.globalAlpha = 0.9; ctx.lineWidth = l.found ? 2.5 * lw : lw;
      ctx.strokeRect(l.box[0], l.box[1], l.box[2] - l.box[0], l.box[3] - l.box[1]);
      ctx.globalAlpha = 1;
    });
    if (sel >= 0 && labels[sel]) {
      const l = labels[sel];
      ctx.setLineDash([]);
      (l.keep || []).forEach(k => {
        const f = keepFrame(k);
        ctx.save(); ctx.translate(f.c[0], f.c[1]); ctx.rotate(f.a);
        ctx.strokeStyle = '#6bd18a'; ctx.setLineDash([4 / view.s, 3 / view.s]); ctx.lineWidth = lw;
        ctx.strokeRect(-f.w / 2, -f.h / 2, f.w, f.h); ctx.restore();
      });
      ctx.setLineDash([]);
      const hs = HS / view.s;  // screen-sized handles
      const knobs = (pts, col = '#ff4d6d') => {
        ctx.fillStyle = '#fff'; ctx.strokeStyle = col; ctx.lineWidth = 1.5 / view.s; ctx.setLineDash([]);
        for (const [, x, y] of pts) { ctx.fillRect(x - hs, y - hs, 2 * hs, 2 * hs); ctx.strokeRect(x - hs, y - hs, 2 * hs, 2 * hs); }
      };
      const f = hasFrame(l) ? frameOf(l) : null;
      // the shape not being edited is drawn thin and dashed
      ctx.strokeStyle = eraseMode || !f ? '#ff4d6d' : '#ffb347';
      ctx.lineWidth = (eraseMode || !f ? 2.5 : 1.2) / view.s;
      if (f && !eraseMode) ctx.setLineDash([5 / view.s, 4 / view.s]);
      ctx.strokeRect(l.box[0], l.box[1], l.box[2] - l.box[0], l.box[3] - l.box[1]);
      if (f) {
        ctx.save(); ctx.translate(f.c[0], f.c[1]); ctx.rotate(f.a);
        ctx.setLineDash(eraseMode ? [5 / view.s, 4 / view.s] : []);
        ctx.strokeStyle = eraseMode ? '#ff4d6d99' : '#ff4d6d'; ctx.lineWidth = (eraseMode ? 1.2 : 2.5) / view.s;
        ctx.strokeRect(-f.w / 2, -f.h / 2, f.w, f.h); ctx.restore();
      }
      const turnKnob = (f, col) => {
        const [ex, ey] = toWorld(f, f.w / 2, 0), [rx, ry] = frameRot(f);
        ctx.setLineDash([]); ctx.lineWidth = 1.5 / view.s;
        ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(rx, ry); ctx.strokeStyle = col; ctx.stroke();
        ctx.beginPath(); ctx.arc(rx, ry, 7 / view.s, 0, 7); ctx.fillStyle = col; ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.stroke();
      };
      if (f && !eraseMode) {
        knobs(frameHandles(f));
        turnKnob(f, '#ff4d6d');
      } else {
        knobs(boxHandles(l.box));
        (l.keep || []).forEach(k => { const kf = keepFrame(k); knobs(frameHandles(kf), '#6bd18a'); turnKnob(kf, '#6bd18a'); });
      }
    }
    if (drag && drag.kind === 'new' && drag.box) {
      const b = drag.box;
      ctx.strokeStyle = '#6bd18a'; ctx.lineWidth = 2 / view.s; ctx.strokeRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
    }
    const L = sel >= 0 && labels[sel], st = L && L.set ? `  type ${L.set.size} px at ${L.set.at.join(', ')}, ${L.set.angle}°` : '';
    const s = L ? `  #${sel} box ${L.box.join(', ')}${st}` : '';
    $('status').textContent = `${Math.round(view.s * 100)}%${s}${eraseMode ? '  (editing erase box)' : ''}`;
  }

  function drawDivider() {  // in screen space: the line, a grip, and which picture is which side
    const d = devicePixelRatio || 1, cw = cv.width / d, ch = cv.height / d, x = Math.round(split * cw) + 0.5;
    ctx.save(); ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.font = '12px system-ui, sans-serif'; ctx.textBaseline = 'top';
    const tag = (t, tx, right) => {
      const w = ctx.measureText(t).width + 10, lx = right ? tx - w : tx;
      ctx.fillStyle = '#000b'; ctx.fillRect(lx, 8, w, 18); ctx.fillStyle = '#e0d4b6'; ctx.fillText(t, lx + 5, 11);
    };
    if (peek) { tag($('cmp').value + '  (C held)', 8, false); ctx.restore(); return; }
    ctx.strokeStyle = '#000a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ch); ctx.stroke();
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#ffb347'; ctx.strokeStyle = '#000a'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, ch / 2, 9, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#33231a'; ctx.beginPath();
    ctx.moveTo(x - 6, ch / 2); ctx.lineTo(x - 2, ch / 2 - 4); ctx.lineTo(x - 2, ch / 2 + 4);
    ctx.moveTo(x + 6, ch / 2); ctx.lineTo(x + 2, ch / 2 - 4); ctx.lineTo(x + 2, ch / 2 + 4); ctx.fill();
    tag($('bg').value, x - 8, true); tag($('cmp').value, x + 8, false);
    ctx.restore();
  }
  const onDivider = sx => img2 && !peek && Math.abs(sx - split * cv.getBoundingClientRect().width) <= 7;

  // ---------- list and form ----------
  function syncRetypeAll() {  // ticked: all; unticked: none; the dash: some
    const c = $('retypeall'), n = labels.filter(l => l.retype).length;
    c.disabled = !labels.length;
    c.checked = !!labels.length && n === labels.length;
    c.indeterminate = n > 0 && n < labels.length;
  }
  $('retypeall').onchange = () => {
    push();
    const on = $('retypeall').checked;
    labels.forEach(l => { l.retype = on; });
    refresh();
  };
  function renderList() {
    syncRetypeAll();
    const el = $('list');
    el.innerHTML = '';
    labels.forEach((l, i) => {
      if (!visible(i)) return;
      const d = document.createElement('div');
      d.className = 'item' + (l.retype ? ' place' : '') + (i === sel ? ' sel' : '');
      d.dataset.i = i;
      const n = document.createElement('span'); n.className = 'n'; n.textContent = i;
      const nm = nameMark(l); if (nm) d.append(n, nm); else d.append(n);
      d.append(document.createTextNode((l.found ? '✦ ' : '') + ((l.lines && l.lines.length ? l.lines.join(' / ') : l.text) || '(empty)')));
      if (l.found) d.title = 'Found by Claude: check its wording and box, then press Checked in its form';
      d.onclick = e => (e.shiftKey || mode === 'merge') && sel >= 0 && i !== sel ? merge(i) : select(i, true);
      el.appendChild(d);
    });
  }
  function select(i, centre_) {
    sel = i;
    if (centre_ && i >= 0) centreOn(i);
    renderList(); renderForm(); draw();
    const it = $('list').querySelector('.item.sel'); if (it) it.scrollIntoView({ block: 'nearest' });
  }
  $('filter').oninput = () => { renderList(); draw(); };

  const TEXTS = ['text', 'where'];
  const BOOLS = [['small', true], ['retype', true], ['clip', false], ['joined', false], ['fix', false], ['reset', false], ['spread', false]];
  const TIPS = {  // what each field does in the map tools (docs/reference/map-upscale.md)
    text: 'The wording exactly as printed on the map.',
    where: 'Where the label sits, in words; goes into the Gemini prompt. "upwards" or "downwards" in it sets which way a slanted name reads.',
    small: 'Hand-lettered name too small for OCR: the check lists it for a look by eye instead of comparing its reading.',
    retype: 'A place name: erased from the scan and set again in the map font before Gemini sees the map. Untick for the title, banner, panel captions and key, which Gemini copies as drawn.',
    clip: 'Erase the whole box, not just the letter shapes. For a name on flat ground where letters touch a line and leave fragments.',
    joined: 'Letters touching a line that runs out of the box (river, mountain, flagpole): erase them too, with the line inside the box except river outlines and coasts. Gemini repaints the gap; add keep for anything that must stay.',
    fix: 'After a Gemini round: for a label kept in its printed lettering (title, caption, key) that Gemini misspelled. Its lettering is cleared and the label set in the map font at 4K. Stays ticked for later rounds.',
    reset: 'After a Gemini round: a place name Gemini garbled, to be set again at 4K by map_letter.py (replaces --only). Applies to the round just checked: untick all before checking a new round.',
    spread: 'The scale bar’s numbers: each word set on its own, evenly from one end of the box to the other.',
    lines: 'Split the name over lines as printed, one per row. Stacked names are set level (or at angle) and fitted to the box.',
    'line spacing': 'Spacing between stacked lines (leading). 1 is the font’s own; lower is tighter.',
    height: 'Type height outright, in map-2k px. Otherwise it is measured from the scan’s ink.',
    angle: 'Reading direction in degrees, clockwise, 0 = left to right. Otherwise measured from the scan’s ink.',
    'nudge x,y': 'Move the set type by this many map-2k px, off something the larger type runs into.',
    'box x0,y0': 'Top-left corner of the label’s box, in map-2k px.',
    'box x1,y1': 'Bottom-right corner of the label’s box, in map-2k px.',
    keep: 'Areas inside the box the eraser must not touch (Book 1: a ship). Add one with the button or K, then drag on the map; drag a green box or its handles to change it, its round knob to turn it (Shift: 15° steps).',
    'type at x,y': 'Placed by hand (the frame on the map): centre of the type, in map-2k px. Overrides the measured place, nudge, height and angle.',
    'type size': 'Type size in map-2k px, set by sizing the frame.',
    'type angle': 'Reading angle in degrees, clockwise, 0 = left to right, set by the frame\u2019s round handle.',
    measured: 'Drop the hand placement: the type goes back to the fit over the printed letters (Measure and fit, step 4).',
  };
  let focusPushed = false;
  function setField(key, val) {  // val === undefined removes the key
    const l = labels[sel];
    if (val === undefined) delete l[key]; else l[key] = val;
  }
  function renderForm() {
    const f = $('form');
    if (sel < 0 || !labels[sel]) { f.innerHTML = ''; $('ftitle').textContent = 'No label selected'; return; }
    const l = labels[sel];
    $('ftitle').textContent = 'Label ' + sel;
    f.innerHTML = '';
    const row = (name, el) => {
      const d = document.createElement('div'); d.className = 'field';
      const lb = document.createElement('label'); lb.textContent = name;
      if (TIPS[name]) d.title = TIPS[name];
      d.append(lb, el); f.appendChild(d);
    };
    const guard = el => {  // one undo step per focus session on a field
      el.addEventListener('focus', () => { focusPushed = false; });
      return el;
    };
    const change = fn => () => { if (!focusPushed) { push(); focusPushed = true; } fn(); afterEdit(); };
    const sec = (title, note) => {  // the fields grouped by the step that uses them
      const d = document.createElement('div'); d.className = 'fsec'; d.textContent = title;
      if (note) { const n = document.createElement('small'); n.textContent = note; d.appendChild(n); }
      f.appendChild(d);
    };
    const check = (k, always, rebuild) => {  // rebuild: ticking it changes which fields apply
      const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!l[k];
      c.onchange = () => { push(); setField(k, c.checked ? true : (always ? false : undefined)); if (rebuild) renderForm(); afterEdit(); };
      row(k, c);
    };
    const lettered = !!(l.retype || l.fix);

    sec('Label', 'step 3');
    if (l.found) {  // map_missed.py's: Claude's reading and a box fitted to the ink, not yet looked at
      const ok = document.createElement('button'); ok.textContent = 'Checked'; ok.title = 'Its wording and box are right: drop the purple mark';
      ok.onclick = () => { push(); setField('found', undefined); renderForm(); afterEdit(); };
      row('found by Claude', ok);
    }
    const nc = nameCheck(l);
    if (nc || l.named) {  // Check names' finding (map_names.py), and the owner's Right as it is
      const d = document.createElement('div'); d.className = 'sugg';
      const say = document.createElement('span');
      say.textContent = !nc ? 'marked right as it is' : { name: 'in the books', words: 'its words are in the books, not together',
        near: 'not in the books: ' + nc.unknown.join(', '), unknown: 'not in the books, nothing close: ' + nc.unknown.join(', ') }[nc.status];
      d.append(say);
      for (const s of (nc && flagged(l) ? nc.suggest : [])) {
        const b = document.createElement('button'); b.textContent = s; b.title = 'Use this wording';
        b.onclick = () => {
          push();
          const ws = s.split(' ');
          if (l.lines && l.lines.length) {  // keep the printed line breaks when the words still fit them
            const per = l.lines.map(x => x.split(' ').filter(Boolean).length);
            if (per.reduce((a, b) => a + b, 0) === ws.length) { let k = 0; l.lines = per.map(n => ws.slice(k, k += n).join(' ')); }
            else delete l.lines;
          }
          setField('text', s); refresh();
        };
        d.append(b);
      }
      if (nc && flagged(l)) {
        const ok = document.createElement('button'); ok.textContent = 'Right as it is'; ok.title = 'The wording is as printed though the books do not hold it: Check names leaves it be';
        ok.onclick = () => { push(); setField('named', wording(l)); refresh(); };
        d.append(ok);
      }
      row('name', d);
    }
    for (const k of TEXTS) {
      const i = guard(document.createElement('input')); i.type = 'text'; i.value = l[k] ?? '';
      i.oninput = change(() => setField(k, i.value));
      row(k, i);
    }
    const ta = guard(document.createElement('textarea')); ta.rows = 3; ta.value = (l.lines || []).join('\n');
    ta.placeholder = 'one printed line each; empty = single line';
    ta.oninput = change(() => { const v = ta.value.split('\n').filter(s => s.length); setField('lines', v.length ? v : undefined); });
    row('lines', ta);
    check('retype', true, true);
    if (lettered) check('spread', false, true);
    check('small', true);

    const num = (key, step) => {
      const i = guard(document.createElement('input')); i.type = 'number'; i.step = step; i.value = l[key] ?? ''; i.dataset.f = key;
      i.oninput = change(() => setField(key, i.value === '' ? undefined : Number(i.value)));
      return i;
    };
    if (lettered) {
      sec('New type', 'steps 4-5: drag its frame, or set here');
      if (l.set && !l.spread) {  // placed by hand: these replace height, angle and nudge (map_letter.py ignores set on spread)
        const sv = (k, step, get, put) => {
          const i = guard(document.createElement('input')); i.type = 'number'; i.step = step; i.value = get(); i.dataset.f = k;
          i.oninput = change(() => { if (i.value !== '') put(Number(i.value)); });
          return i;
        };
        const sx = sv('setx', 1, () => l.set.at[0], v => { l.set.at[0] = v; }), sy = sv('sety', 1, () => l.set.at[1], v => { l.set.at[1] = v; });
        const sp = document.createElement('div'); sp.className = 'pair'; sp.append(sx, sy);
        row('type at x,y', sp);
        row('type size', sv('setsize', 0.5, () => l.set.size, v => { l.set.size = Math.max(v, 1); }));
        row('type angle', sv('setangle', 0.5, () => l.set.angle, v => { l.set.angle = v; }));
        const back = document.createElement('button'); back.textContent = 'Use the fit';
        back.onclick = () => { push(); delete l.set; renderForm(); afterEdit(); };
        row('measured', back);
      } else {
        row('height', num('height', 1));
        row('angle', num('angle', 0.5));
        const nx = guard(document.createElement('input')), ny = guard(document.createElement('input'));
        [nx, ny].forEach(i => { i.type = 'number'; i.step = 1; });
        nx.value = l.nudge ? l.nudge[0] : ''; ny.value = l.nudge ? l.nudge[1] : '';
        nx.oninput = ny.oninput = change(() => {
          if (nx.value === '' && ny.value === '') setField('nudge', undefined);
          else setField('nudge', [Number(nx.value || 0), Number(ny.value || 0)]);
        });
        const pair = document.createElement('div'); pair.className = 'pair'; pair.append(nx, ny);
        row('nudge x,y', pair);
      }
      const ln = num('leading', 0.05); ln.min = 0.3; ln.max = 3; ln.placeholder = '1';
      const lr = guard(document.createElement('input')); lr.type = 'range'; lr.min = 0.3; lr.max = 2; lr.step = 0.01; lr.value = l.leading ?? 1;
      ln.addEventListener('input', () => { lr.value = ln.value || 1; });
      lr.oninput = change(() => { const v = Number(lr.value); ln.value = v === 1 ? '' : v; setField('leading', v === 1 ? undefined : v); });
      lr.onchange = () => lr.blur();  // let go of it, so Ctrl+Z and the arrow keys act on the map again
      const lp = document.createElement('div'); lp.className = 'pair'; lp.append(lr, ln);
      row('line spacing', lp);
    }

    sec('Box', l.retype ? 'step 6 erases what is inside it' : 'where the label is');
    const bx = [0, 1, 2, 3].map(j => {
      const i = guard(document.createElement('input')); i.type = 'number'; i.step = 1; i.value = l.box[j]; i.dataset.f = 'box' + j;
      i.oninput = change(() => { l.box[j] = Number(i.value) || 0; });
      return i;
    });
    const p1 = document.createElement('div'); p1.className = 'pair'; p1.append(bx[0], bx[1]);
    const p2 = document.createElement('div'); p2.className = 'pair'; p2.append(bx[2], bx[3]);
    row('box x0,y0', p1); row('box x1,y1', p2);
    if (l.retype) { check('clip', false); check('joined', false); }
    if (l.retype) {
      const k = document.createElement('div'); k.className = 'keeps';
      (l.keep || []).forEach((b, j) => {
        const r = document.createElement('div'); r.textContent = b.slice(0, 4).join(', ') + (b[4] ? `, ${b[4]}°` : '') + ' ';
        const x = document.createElement('button'); x.textContent = '\u00d7'; x.title = 'Remove this keep box';
        x.onclick = () => { push(); l.keep.splice(j, 1); if (!l.keep.length) delete l.keep; renderForm(); afterEdit(); };
        r.appendChild(x); k.appendChild(r);
      });
      const add = document.createElement('button'); add.textContent = 'Add keep box'; add.title = 'Then drag on the map round what the eraser must leave (K)';
      add.onclick = startKeep; k.appendChild(add);
      row('keep', k);
    }

    sec('After a Gemini round', 'steps 8-9');
    if (l.retype) check('reset', false);
    else check('fix', false, true);
    const others = Object.keys(l).filter(k => ![...TEXTS, ...BOOLS.map(b => b[0]), 'lines', 'leading', 'height', 'angle', 'nudge', 'box', 'keep', 'set', 'found', 'named'].includes(k));
    if (others.length) { const k = document.createElement('div'); k.style.color = 'var(--dim)'; k.textContent = others.join(', ') + ' (kept as is)'; row('other', k); }
  }
  // after a form edit: redraw and refresh list text, without rebuilding the form under the cursor
  function afterEdit() { renderListKeep(); draw(); dirty(); if (curStep === 8) renderPanel(); }
  function renderListKeep() {
    syncRetypeAll();
    const it = $('list').querySelector(`.item[data-i="${sel}"]`);
    if (it) { const l = labels[sel]; const nm = it.querySelector('.nm'); if (nm && !flagged(l)) nm.remove();
      it.lastChild.textContent = (l.lines && l.lines.length ? l.lines.join(' / ') : l.text) || '(empty)'; it.classList.toggle('place', !!l.retype); it.firstChild.style.color = ''; }
  }
  function refresh() { renderList(); renderForm(); draw(); dirty(); }

  // ---------- mouse (and one finger, as the left button) ----------
  const clampBox = b => { b[0] = Math.round(b[0]); b[1] = Math.round(b[1]); b[2] = Math.round(b[2]); b[3] = Math.round(b[3]); };
  function pressAt(e) {
    if (e.button !== 0 && e.button !== 1) return;
    const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
    const [mx, my] = toMap(sx, sy);
    if (mode === 'draw' || mode === 'keep') { drag = { kind: 'new', keep: mode === 'keep', x: mx, y: my, box: null }; return; }
    if (e.button === 0 && !spaceDown && onDivider(sx)) { drag = { kind: 'split' }; return; }
    if (e.button === 1 || spaceDown) { drag = { kind: 'pan', sx, sy, vx: view.x, vy: view.y }; cv.style.cursor = 'grabbing'; return; }
    const h = hit(sx, sy);
    if (h.kind === 'box' && h.i !== sel && sel >= 0 && (e.shiftKey || mode === 'merge')) { merge(h.i); return; }
    if (mode === 'merge') endMerge();
    if (h.kind === 'rot') { push(); ensureSet(labels[sel]); drag = { kind: 'rot' }; }
    else if (h.kind === 'fsize') { push(); ensureSet(labels[sel]); drag = { kind: 'fsize', n: h.n, f: frameOf(labels[sel]) }; }
    else if (h.kind === 'size') { push(); drag = { kind: 'size', n: h.n }; }
    else if (h.kind === 'ksize') { push(); drag = { kind: 'ksize', k: h.k, n: h.n, f: keepFrame(labels[sel].keep[h.k]) }; }
    else if (h.kind === 'krot') { push(); drag = { kind: 'krot', k: h.k }; }
    else if (h.kind === 'kmove') drag = { kind: 'kmove', k: h.k, mx, my, orig: labels[sel].keep[h.k].slice(), pushed: false };
    else if (h.kind === 'box') {
      if (h.i !== sel) select(h.i, false);
      const l = labels[sel];
      drag = onFrame(l) ? { kind: 'fmove', mx, my, orig: frameOf(l).c.slice(), pushed: false }
        : { kind: 'move', mx, my, orig: l.box.slice(), pushed: false };
    } else { drag = { kind: 'pan', sx, sy, vx: view.x, vy: view.y, click: true }; cv.style.cursor = 'grabbing'; }
  }
  function dragTo(e) {
    const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
    const [mx, my] = toMap(sx, sy);
    if (!drag) {
      if ((e.composedPath ? e.composedPath()[0] : e.target) === cv) {  // the window sees the sheet, not the canvas
        const h = mode === 'draw' || mode === 'keep' ? { kind: 'draw' } : hit(sx, sy);
        cv.style.cursor = spaceDown ? 'grab' : h.kind !== 'draw' && onDivider(sx) ? 'col-resize' : h.kind === 'draw' ? 'crosshair' : h.kind === 'rot' || h.kind === 'krot' ? 'alias'
          : h.kind === 'size' || h.kind === 'fsize' || h.kind === 'ksize' ? (h.n.length === 2 ? (h.n === 'nw' || h.n === 'se' ? 'nwse-resize' : 'nesw-resize') : (h.n === 'n' || h.n === 's' ? 'ns-resize' : 'ew-resize'))
          : h.kind === 'box' || h.kind === 'kmove' ? 'move' : 'grab';
      }
      return;
    }
    if (drag.kind === 'split') {
      split = Math.min(1, Math.max(0, sx / r.width)); draw();
    } else if (drag.kind === 'pan') {
      const dx = sx - drag.sx, dy = sy - drag.sy;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      view.x = drag.vx + dx; view.y = drag.vy + dy; draw();
    } else if (drag.kind === 'new') {
      drag.box = [Math.min(drag.x, mx), Math.min(drag.y, my), Math.max(drag.x, mx), Math.max(drag.y, my)]; draw();
    } else if (drag.kind === 'move') {
      const dx = mx - drag.mx, dy = my - drag.my;
      if (!drag.pushed) { if (Math.hypot(dx, dy) * view.s < 3) return; push(); drag.pushed = true; }
      const l = labels[sel];
      l.box = [drag.orig[0] + dx, drag.orig[1] + dy, drag.orig[2] + dx, drag.orig[3] + dy]; clampBox(l.box);
      boxChanged();
    } else if (drag.kind === 'kmove') {
      const dx = mx - drag.mx, dy = my - drag.my;
      if (!drag.pushed) { if (Math.hypot(dx, dy) * view.s < 3) return; push(); drag.pushed = true; }
      const b = [drag.orig[0] + dx, drag.orig[1] + dy, drag.orig[2] + dx, drag.orig[3] + dy]; clampBox(b);
      labels[sel].keep[drag.k] = drag.orig[4] ? [...b, drag.orig[4]] : b; keepChanged();
    } else if (drag.kind === 'ksize') {  // along the box's own sides: the opposite side stays put
      const f = drag.f, n = drag.n, [u, v] = toLocal(f, mx, my);
      let L = -f.w / 2, R = f.w / 2, T = -f.h / 2, B = f.h / 2;
      if (n.includes('w')) L = Math.min(u, R - 2);
      if (n.includes('e')) R = Math.max(u, L + 2);
      if (n.includes('n')) T = Math.min(v, B - 2);
      if (n.includes('s')) B = Math.max(v, T + 2);
      const k = labels[sel].keep[drag.k];
      labels[sel].keep[drag.k] = keepOf({ c: toWorld(f, (L + R) / 2, (T + B) / 2), w: R - L, h: B - T }, k[4]);
      keepChanged();
    } else if (drag.kind === 'krot') {
      const k = labels[sel].keep[drag.k], f = keepFrame(k);
      let a = Math.atan2(my - f.c[1], mx - f.c[0]) * 180 / Math.PI;
      a = e.shiftKey ? Math.round(a / 15) * 15 : Math.round(a * 2) / 2;
      labels[sel].keep[drag.k] = keepOf(f, a % 360 || 0); keepChanged();
    } else if (drag.kind === 'size') {
      const b = labels[sel].box, n = drag.n;
      if (n.includes('w')) b[0] = Math.min(mx, b[2] - 2);
      if (n.includes('e')) b[2] = Math.max(mx, b[0] + 2);
      if (n.includes('n')) b[1] = Math.min(my, b[3] - 2);
      if (n.includes('s')) b[3] = Math.max(my, b[1] + 2);
      clampBox(b); boxChanged();
    } else if (drag.kind === 'fmove') {
      const dx = mx - drag.mx, dy = my - drag.my;
      if (!drag.pushed) { if (Math.hypot(dx, dy) * view.s < 3) return; push(); ensureSet(labels[sel]); drag.pushed = true; }
      labels[sel].set.at = [r1(drag.orig[0] + dx), r1(drag.orig[1] + dy)];
      boxChanged();
    } else if (drag.kind === 'fsize') {  // the type keeps its proportions; the opposite side stays put
      const f = drag.f, n = drag.n, [u, v] = toLocal(f, mx, my);
      const L = -f.w / 2, R = f.w / 2, T = -f.h / 2, B = f.h / 2, rs = [];
      if (n.includes('e')) rs.push((u - L) / f.w); if (n.includes('w')) rs.push((R - u) / f.w);
      if (n.includes('s')) rs.push((v - T) / f.h); if (n.includes('n')) rs.push((B - v) / f.h);
      const r = Math.max(Math.max(...rs), 6 / f.size), w = f.w * r, h = f.h * r;
      if (!Number.isFinite(r) || !(f.w > 0 && f.h > 0)) return;  // a frame with no width (no text yet) cannot be scaled
      const cu = n.includes('e') ? L + w / 2 : n.includes('w') ? R - w / 2 : 0;
      const cv_ = n.includes('s') ? T + h / 2 : n.includes('n') ? B - h / 2 : 0;
      const c = toWorld(f, cu, cv_), l = labels[sel];
      l.set.at = [r1(c[0]), r1(c[1])]; l.set.size = r1(f.size * r);
      boxChanged();
    } else if (drag.kind === 'rot') {
      const l = labels[sel], [cx, cy] = l.set.at;
      let a = Math.atan2(my - cy, mx - cx) * 180 / Math.PI;
      a = e.shiftKey ? Math.round(a / 15) * 15 : Math.round(a * 2) / 2;
      l.set.angle = a; renderFormValues(); draw(); dirty();
    }
  }
  function release() {
    if (!drag) return;
    const d = drag; drag = null; cv.style.cursor = 'grab';
    if (d.kind === 'new' && d.keep) {
      mode = null;
      if (d.box && d.box[2] - d.box[0] > 3 && d.box[3] - d.box[1] > 3 && sel >= 0) {
        push();
        const l = labels[sel];
        l.keep = [...(l.keep || []), d.box.map(Math.round)];
        renderForm(); msg('Keep box added: Erase will leave what is inside it');
      }
      draw();
    } else if (d.kind === 'new') {
      mode = null; $('add').classList.remove('on');
      if (d.box && d.box[2] - d.box[0] > 3 && d.box[3] - d.box[1] > 3) {
        push();
        const b = d.box.map(Math.round);
        labels.push({ text: '', box: b, where: '', small: false, retype: true });
        sel = labels.length - 1;
        refresh();
        msg('New label added: set its text');
        const t = $('form').querySelector('input[type=text]'); if (t) t.focus();
      } else draw();
    } else if (d.kind === 'pan' && d.click && !d.moved) select(-1, false);
    else if (['rot', 'fsize', 'fmove', 'kmove', 'ksize', 'krot'].includes(d.kind)) renderForm();  // the form now shows the hand placement
    dirty();
  }
  cv.addEventListener('mousedown', pressAt);
  on(window, 'mousemove', dragTo);
  on(window, 'mouseup', release);
  // a second finger landing: the drag it interrupts is undone, and the pinch takes over
  function cancelDrag() {
    const d = drag; drag = null; cv.style.cursor = 'grab';
    if (!d) return;
    if (['rot', 'fsize', 'size', 'ksize', 'krot'].includes(d.kind) || d.pushed) { restore(undoStack.pop()); renderForm(); }
    draw();
  }
  const finger = (x, y) => ({ clientX: x, clientY: y, button: 0, shiftKey: false, target: cv });
  MapTouch.wire(cv, {
    down: (x, y) => pressAt(finger(x, y)), move: (x, y) => dragTo(finger(x, y)), up: release, cancel: cancelDrag,
    getView: () => ({ ...view }), setView: v => { view = v; draw(); },
  });
  function boxChanged() { renderFormValues(); draw(); dirty(); }
  function keepChanged() { draw(); dirty(); }  // the form's keep list is redrawn on mouseup
  function renderFormValues() {  // update numeric inputs in place
    if (sel < 0) return;
    const l = labels[sel], put = (k, v) => { const i = $('form').querySelector(`input[data-f="${k}"]`); if (i) i.value = v; };
    put('angle', l.angle ?? '');
    l.box.forEach((v, j) => put('box' + j, v));
    if (l.set) { put('setx', l.set.at[0]); put('sety', l.set.at[1]); put('setsize', l.set.size); put('setangle', l.set.angle); }
  }

  // ---------- keys ----------
  function typing() { const a = root.activeElement; return a && (a.tagName === 'INPUT' && a.type !== 'checkbox' || a.tagName === 'TEXTAREA'); }
  on(window, 'keydown', e => {
    if (!e.key || !keys.owns(e)) return;  // the dashboard's, or the drawer's  // autofill sends keydowns with no key
    if ($('view').open) return;  // the viewer takes the keys (Esc shuts it)
    if (e.key === ' ' && !typing()) { spaceDown = true; e.preventDefault(); return; }
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.key.toLowerCase() === 's') { e.preventDefault(); save(); return; }
    if (ctrl && e.key.toLowerCase() === 'z' && !e.shiftKey && !typing()) { e.preventDefault(); undo(); return; }
    if (ctrl && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) && !typing()) { e.preventDefault(); redo(); return; }
    if (typing()) { if (e.key === 'Escape') root.activeElement.blur(); return; }
    if (e.key === 'Escape') { mode = null; $('add').classList.remove('on'); $('merge').classList.remove('on'); return; }
    if (e.key.toLowerCase() === 'n') { startDraw(); e.preventDefault(); }
    else if (e.key.toLowerCase() === 'f') fit();
    else if (e.key === '+' || e.key === '=') zoomBy(1.5);
    else if (e.key === '-') zoomBy(1 / 1.5);
    else if (e.key.toLowerCase() === 'k') startKeep();
    else if (e.key.toLowerCase() === 'p') togglePreview();
    else if (e.key.toLowerCase() === 'h') { if (!hideAll) { hideAll = true; draw(); } }
    else if (e.key.toLowerCase() === 'c') { if (img2 && !peek) { peek = true; draw(); } }
    else if (e.key === 'Delete') del();
    else if (e.key === '[' || e.key === ']') toggleTray(e.key === '[' ? 'left' : 'right');
    else if (e.key.toLowerCase() === 'm') startMerge();
    else if (e.key.toLowerCase() === 'e') toggleErase();
    else if (e.key.startsWith('Arrow') && sel >= 0) {
      e.preventDefault();
      const s = e.shiftKey ? 10 : 1, l = labels[sel], b = l.box;
      const dx = e.key === 'ArrowLeft' ? -s : e.key === 'ArrowRight' ? s : 0;
      const dy = e.key === 'ArrowUp' ? -s : e.key === 'ArrowDown' ? s : 0;
      if (!e.repeat) push();
      if (onFrame(l)) { const had = !!l.set; ensureSet(l); l.set.at = [r1(l.set.at[0] + dx), r1(l.set.at[1] + dy)]; if (!had) renderForm(); }
      else l.box = [b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy];
      boxChanged();
    }
  });
  on(window, 'keyup', e => {
    if (e.key === ' ') spaceDown = false;
    if (e.key.toLowerCase() === 'h' && hideAll) { hideAll = false; draw(); }
    if (e.key.toLowerCase() === 'c' && peek) { peek = false; draw(); }
  });
  on(window, 'blur', () => { if (hideAll || peek) { hideAll = peek = false; draw(); } });

  // ---------- actions ----------
  function startKeep() {
    const l = labels[sel];
    if (!l || !l.retype) { msg('Select a place name first: a keep box protects something inside its box from Erase'); return; }
    if (onFrame(l)) toggleErase();  // keep boxes are edited with the erase box
    mode = 'keep'; msg('Drag on the map round what Erase must leave (Esc cancels)');
  }
  function startDraw() { mode = 'draw'; $('add').classList.add('on'); msg('Drag on the map to draw the new box (Esc cancels)'); }
  function startMerge() {
    if (sel < 0) { msg('Select a label first, then merge another into it'); return; }
    mode = 'merge'; $('add').classList.remove('on'); $('merge').classList.add('on');
    msg('Click the label to merge into this one (Esc cancels)');
  }
  function endMerge() { mode = null; $('merge').classList.remove('on'); }
  // one name printed over two lines that OCR read as two boxes: the selected label keeps its ticks and
  // where; the lines go top to bottom, the box covers both, and the old type frame and ink are dropped
  function merge(i) {
    const a = labels[sel], b = labels[i];
    const linesOf = l => l.lines && l.lines.length ? l.lines : [l.text || ''];
    const [top, bot] = (a.box[1] + a.box[3]) <= (b.box[1] + b.box[3]) ? [a, b] : [b, a];
    push();
    a.lines = [...linesOf(top), ...linesOf(bot)].filter(t => t.length);
    a.text = a.lines.join(' ');
    a.box = [Math.min(a.box[0], b.box[0]), Math.min(a.box[1], b.box[1]), Math.max(a.box[2], b.box[2]), Math.max(a.box[3], b.box[3])];
    if (b.keep) a.keep = [...(a.keep || []), ...b.keep];
    delete a.set; delete a.ink;
    labels.splice(i, 1);
    if (i < sel) sel--;
    endMerge(); refresh();
    msg(`Merged label ${i} in (Ctrl+Z undoes)`);
  }
  function toggleErase() { eraseMode = !eraseMode; $('ebox').classList.toggle('on', eraseMode); draw(); }
  function togglePreview() { preview = !preview; $('prev').classList.toggle('on', preview); draw(); }
  // confirm() in the page: the app's browser pane answers the browser's own confirm() with Cancel unseen
  function ask(text, ok = 'OK') {
    const d = $('ask');
    $('askt').textContent = text; $('askok').textContent = ok;
    return new Promise(res => {
      const done = v => { $('askok').onclick = $('askno').onclick = d.onclose = null; if (d.open) d.close(); res(v); };
      $('askok').onclick = () => done(true); $('askno').onclick = () => done(false); d.onclose = () => done(false);
      d.showModal(); $('askok').focus();
    });
  }
  function showPic(src, title) {
    const d = $('view');
    d.classList.remove('full'); $('viewt').textContent = title; $('viewi').src = src;
    $('viewx').onclick = () => d.close(); $('viewi').onclick = () => d.classList.toggle('full');
    d.showModal(); $('viewx').focus();
  }
  async function del() {
    if (sel < 0) return;
    if (!(await ask(`Delete label ${sel}?`, 'Delete'))) return;
    push(); labels.splice(sel, 1); sel = -1; refresh();
  }
  async function save() {
    const body = snap();
    const r = await fetch(`/api/maplabels/${encodeURIComponent(book)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { savedJson = body; dirty(); msg(`Saved ${labels.length} labels (previous kept as labels.json.bak)`); await refreshState(); renderPanel(); return true; }
    msg('Save failed: ' + (j.error || r.status), 6000);
    return false;
  }
  // Fit hand-placed too: every place name takes map_fit.py's placement, the hand ones dropped
  async function fitAll() {
    const hand = lettered().filter(l => l.set && !l.spread && !l.height);
    if (!hand.length) return;
    if (!(await ask(`Drop the hand placement on ${hand.length} place name(s), so each takes the fit? Ctrl+Z undoes it.`, 'Fit them'))) return;
    push(); hand.forEach(l => { delete l.set; }); renderForm(); afterEdit(); renderPanel();
    const need = hand.filter(l => !(l.ink && l.ink.fit) || stale(l)).length;
    msg(`${hand.length} name(s) now take the fit` + (need ? `; ${need} not fitted yet or with a box moved since: press Measure and fit` : ''), 8000);
  }
  $('clearreset').onclick = clearReset;
  function clearReset() {
    const n = labels.filter(l => l.reset).length;
    if (!n) { msg('No label is marked reset'); return; }
    push(); labels.forEach(l => { delete l.reset; }); renderForm(); afterEdit();
    msg(`Cleared reset on ${n} label(s)`);
  }
  $('add').onclick = startDraw; $('merge').onclick = startMerge; $('del').onclick = del; $('save').onclick = save;
  $('undo').onclick = undo; $('redo').onclick = redo; $('prev').onclick = togglePreview; $('ebox').onclick = toggleErase;
  // ---------- the steps (docs/reference/map-upscale.md) ----------
  let S = { files: {}, rounds: [], running: null, err: '' };   // /api/map/<book>/state
  let curStep = 0, curRound = 1, roundSet = false;
  let busy = false;
  const logs = {};            // key -> {code, out}
  let logOpen = false, aboutOpen = false, received = null;

  async function refreshState() {
    try {
      const r = await fetch(`/api/map/${encodeURIComponent(book)}/state`, { cache: 'no-store' });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || r.status);
      S = { ...j, err: '' };
    } catch (e) { S = { files: {}, rounds: [], running: null, err: String(e.message || e) }; }
    await loadLetteredFrom();
    await loadNames();
    await setBase();
    renderRail();
    $('job').textContent = S.err ? 'map steps unavailable: ' + S.err : S.running ? 'running: ' + S.running : '';
    opts.changed?.();  // the dashboard reads the book's steps again
  }
  const mt = k => (S.files[k] ? S.files[k].mtime : null);
  const latest = () => S.rounds.length ? Math.max(...S.rounds) : 0;
  const nextFree = () => latest() + 1;
  const roundFile = n => Object.keys(S.files).find(k => new RegExp(`^map-gemini-${n}\\.(png|jpg|webp)$`).test(k));
  const imageFiles = () => Object.keys(S.files).filter(k => /\.(png|jpe?g|webp)$/i.test(k));
  function activeRound() { return S.rounds.includes(curRound) ? curRound : latest(); }
  const lettered = () => labels.filter(l => l.retype || l.fix);

  // done / todo / stale, from the files' times and the label list
  let letteredFrom = null;  // map-labels-lettered.json: the list step 6 last ran on
  const IDLE = new Set(['ok', 'small', 'reset', 'ink']);
  function letterSig(list) { return JSON.stringify(list.map(l => Object.keys(l).filter(k => !IDLE.has(k)).sort().map(k => [k, l[k]]))); }
  async function loadLetteredFrom() {
    letteredFrom = null;
    if (!mt('map-labels-lettered.json')) return;
    try { letteredFrom = await (await fetch(at('map-labels-lettered.json') + '?t=' + mt('map-labels-lettered.json'), { cache: 'no-store' })).json(); } catch (e) {}
  }
  function status(n) {
    const lab = mt('labels.json'), lt = mt('map-2k-lettered.jpg'), er = mt('map-2k-erased.jpg');
    const rd = activeRound(), rf = rd && roundFile(rd), ck = rd && mt(`map-check-${rd}/aligned.png`);
    switch (n) {
      case 1: return !mt('map-2k.png') ? 'todo' : mt('map.png') > mt('map-2k.png') ? 'stale' : 'done';
      case 2: return lab ? 'done' : 'todo';
      case 3: return mt('labels-checked.txt') ? 'done' : 'todo';
      case 4: {
        const ink = lettered().filter(l => l.ink);
        if (!ink.length) return 'todo';
        return ink.some(stale) ? 'stale' : 'done';
      }
      case 5: return lt ? 'done' : 'todo';
      case 6: {
        if (!lt || !er) return 'todo';
        // out of date only if a field erase or letter reads has changed since (not ok, small, reset, ink)
        const changed = letteredFrom ? letterSig(labels) !== letterSig(letteredFrom) : er < lab;
        return changed || lt < er || er < mt('map-2k.png') ? 'stale' : 'done';
      }
      case 7: return !rd ? 'todo' : mt(rf) < lt ? 'stale' : 'done';
      case 8: return !ck ? 'todo' : ck < mt(rf) ? 'stale' : 'done';
      case 9: return !mt('map-4k.webp') || !rd ? 'todo' : mt('map-4k.webp') < mt(rf) || (mt(`map-check-${rd}/H.json`) || 0) > mt('map-4k.webp') ? 'stale' : 'done';
      // as book_status.py's sepia_shown(): the import bakes map-sepia.webp from a newer map-4k.webp, but
      // leaves book.js untouched when it already names it, so book.js's date says nothing (Book 6)
      case 10: return !S.book ? 'todo' : (mt('map-sepia.webp') || 0) < mt('map-4k.webp') ? 'stale' : 'done';
    }
  }

  const STEPS = [
    { n: 1, short: 'Upscale', name: 'Upscale scan', run: 'upscale', bg: () => ['map.png'],
      text: 'Real-ESRGAN makes map-2k.png, 2048 px wide, from the original map.png in the book\'s folder. It and every file after it, but map-4k.webp, go in the folder\'s work/. About 10 seconds on the GPU. Everything after this works on map-2k.png.' },
    { n: 2, short: 'Draft', name: 'Draft labels (OCR)', bg: () => ['map-2k.png'],
      text: 'OCR reads boxes off map-2k.png as a first label list: PaddleOCR when tools/.venv-paddle is set up (Book 4: about 55 of 62 right), else EasyOCR. It is only a start, to correct by hand in the next step, and takes a minute or more. If a list already exists it is replaced, and the old one is kept as labels.json.bak.' },
    { n: 3, short: 'Labels', name: 'Labels: wording and boxes (by hand)', bg: () => ['map-2k.png'],
      text: 'Correct every label\'s wording and box by eye, and add what OCR missed (New box, N). The draft ticks retype on every label except those surely not a place name (another book\'s key and captions, caption words, the title\'s lines, the key\'s entries); once the wording is right, Untick captions does the same again. Untick it on the title, banner and any other captions they missed, which Gemini copies as drawn, and check the ones left unticked are not place names. Save with Ctrl+S. When the list is right, press Labels checked to mark this step done.' },
    { n: 4, short: 'Measure', name: 'Measure', run: 'measure', bg: () => ['map-2k.png'],
      text: 'Measure and fit reads the scan\'s ink in each place name\'s box and fits the type over the printed letters (place, angle, size), as the lettering step will set it; a name you placed by hand keeps your placement. Fit hand-placed too drops those hand placements, so every name takes the fit (Ctrl+Z undoes it; save to keep it). Run Measure and fit again after moving boxes: a red dashed outline marks a label whose box moved since.' },
    { n: 5, short: 'Lettering', name: 'Lettering: adjust over the original (by hand)', bg: () => ['map-2k.png'], preview: true,
      text: 'The preview sets each place name in type over the original scan. Fix what is off by dragging the name’s frame: move it, resize it by its handles, turn it by the round handle (or lines, line spacing). Hold H to see the map under the boxes. Save, then measure again if you moved an erase box (E).' },
    { n: 6, short: 'Erase + letter', name: 'Erase and letter', bg: () => ['map-2k-lettered.jpg', 'map-2k-erased.jpg', 'map-2k.png'],
      text: 'Erase takes the place names out of the scan; Letter sets them again in the map font (Cabin, or the one maps/<book>/font.txt names). The result, map-2k-lettered.jpg, is the picture Gemini gets. Look at it: a letter joined to a line can survive as a fragment (tick clip on that label, or keep to protect something).' },
    { n: 7, short: 'Gemini', name: 'Gemini', bg: () => ['map-2k-lettered.jpg', 'map-2k.png'],
      text: 'Send to agent puts the request in the agent drawer as a run on agy, with the three pictures and the prompt; press Send there. Its picture becomes this round and Check runs on it. Or by hand: start a new Gemini chat (Pro), attach three pictures in this order: the example before (Book 1\'s lettered picture), the example after (its round 8), then this map\'s lettered picture; give it the prompt, then bring the result back here. Do not use edit prompts: each repaints the whole picture.' },
    { n: 8, short: 'Check', name: 'Check', run: 'check', bg: () => [`map-check-${activeRound()}/aligned.png`, `map-gemini-${activeRound()}.jpg`, 'map-2k.png'],
      text: 'Lines Gemini\'s picture up with the scan and flags colour and shape changes, then reads its labels against the list. Open labels.png and compare every label by eye; the OCR diff, listed under the buttons, is only a hint (click a row to go to its label; its button ticks reset or fix). Tick reset on place names Gemini garbled, and fix on kept labels it garbled (title, captions, key), then Save.' },
    { n: 9, short: 'Finish', name: 'Finish', run: 'finish', bg: () => ['map-4k.webp', 'map-2k.png'],
      text: 'Upscales the round 4x, warps it onto the 4K frame, wipes Gemini\'s lettering round each label ticked reset (and fix) and sets those again in the map font, removes the sparkle mark and writes map-4k.webp. With none ticked reset, Gemini\'s names stand, unless "Set every place name again" is ticked. Look at map-4k-sheet.png. The map it replaces is kept, with its sheet, under Earlier finishes, named by the round that made it: click one to show it below, Restore to make it map-4k.webp again (then import, step 10).' },
    { n: 10, short: 'Import', name: 'Import and view', run: 'import', bg: () => ['map-4k.webp', 'map-2k.png'],
      text: 'Imports the book again which bakes map-4k.webp into map-sepia.webp, the file the player shows, then open the player and look at the map there.' },
  ];

  function renderRail() {
    $('steps').innerHTML = STEPS.map(s => {
      const st = status(s.n);
      return `<button class="step ${st}${s.n === curStep ? ' open' : ''}" data-step="${s.n}" title="${esc(s.name)}: ${st === 'stale' ? 'out of date' : st === 'done' ? 'done' : 'not done'}"><i></i>${s.n} ${esc(s.short)}</button>`;
    }).join('');
  }
  $('steps').onclick = e => { const b = e.target.closest('[data-step]'); if (b) { const n = Number(b.dataset.step); n === curStep ? closePanel() : openStep(n); } };

  async function setPreview(on) { preview = on; $('prev').classList.toggle('on', on); }
  async function setBg(name) {
    const files = imageFiles();
    const sel_ = $('bg').value;
    $('bg').innerHTML = files.map(f => `<option>${esc(f)}</option>`).join('');
    if (name && files.includes(name)) $('bg').value = name;
    else if (files.includes(sel_)) $('bg').value = sel_;
    await loadImg($('bg').value || null);
    const c = $('cmp').value;  // the compare picture stays across steps while it exists
    $('cmp').innerHTML = '<option value="">Compare with: none</option>' + files.map(f => `<option>${esc(f)}</option>`).join('');
    $('cmp').value = files.includes(c) ? c : '';
    if ($('cmp').value !== c || (c && !img2)) await loadCmp();
  }
  async function reloadBg() { await setBg(); }
  async function openStep(n) {
    curStep = n;
    const s = STEPS[n - 1];
    if (!roundSet) curRound = n === 7 ? nextFree() : latest() || 1;
    else if (n === 7 && S.rounds.includes(curRound) && !received) curRound = nextFree();
    const pick = s.bg().find(f => S.files[f]);
    setPreview(!!s.preview);
    renderRail(); renderPanel();
    await setBg(pick);
    draw();
  }
  function closePanel() { curStep = 0; $('panel').hidden = true; renderRail(); resize(); }

  // a button's description is its hover text, and listed again under "About this step"
  let tips = [];
  function tip(label, desc) { tips.push([label, desc]); return ` title="${esc(desc)}"`; }
  function runBtn(label, attrs = '', desc = '') { return `<button class="primary" data-run ${attrs}${desc ? tip(label, desc) : ''}>${esc(label)}</button>`; }
  function aboutHtml(text) {
    return `<details class="about"${aboutOpen ? ' open' : ''}><summary>About this step</summary><p>${esc(text)}</p>${tips.length ? `<ul>${tips.map(([l, d]) => `<li><b>${esc(l)}</b>: ${esc(d)}</li>`).join('')}</ul>` : ''}</details>`;
  }
  function logHtml(key) {
    const l = logs[key]; if (!l) return '';
    return `<details class="log" ${logOpen || l.code ? 'open' : ''}><summary>${l.code ? '<span class="bad">failed (exit ' + l.code + ')</span>' : 'output (exit 0)'}</summary><pre>${esc(l.out || '(no output)')}</pre></details>`;
  }
  function roundInput() {
    return `<label>Round <input type="number" id="rnd" min="0" max="999" value="${curRound}"></label>`;
  }
  function renderPanel() {
    const p = $('panel'), s = STEPS[curStep - 1];
    if (!s) { p.hidden = true; return; }
    p.hidden = false;
    const st = status(s.n), stTxt = st === 'done' ? 'done' : st === 'stale' ? 'out of date' : 'not done';
    const rd = curRound, noRun = S.err ? ' disabled' : '';
    let h = `<h4>${s.n}. ${esc(s.name)} <span class="note">(${stTxt})</span></h4>`;
    tips = [];
    const files = S.files;
    switch (s.n) {
      case 1:
        h += `<div class="row">${runBtn('Upscale', 'data-do="upscale"' + noRun)}${files['map.png'] ? '' : '<span class="bad">no map.png in the folder: fetch the book first</span>'}</div>`; break;
      case 2:
        h += `<div class="row">${runBtn(files['labels.json'] ? 'Draft again (replaces the list)' : 'Draft', 'data-do="draft"' + noRun)}</div>`; break;
      case 3: {
        const places = labels.filter(l => l.retype).length, done = !!mt('labels-checked.txt');
        const found = labels.filter(l => l.found).length;
        h += `<div class="row">${done ? `<button data-do="unchecked"${tip('Not checked after all', 'Marks step 3 not done again')}>Not checked after all</button>`
          : `<button class="primary" data-do="checked"${tip('Labels checked', 'Marks step 3 done: every label\'s wording and box is right')}>Labels checked</button>`}
  ${runBtn('Untick captions', 'data-do="retype"' + noRun, 'Saves, then unticks retype on what is surely not a place name: caption words (map, banner, arms, key, scale), the title\'s lines stacked on them, the key\'s entries')}
  ${runBtn('Check names', 'data-do="names"' + noRun, 'Saves, then checks every wording against the place names in the downloaded books\' text and the other checked maps: a ? marks one close to a known name (pick the suggestion in its form), a ✗ one with nothing close. A few seconds, no AI')}
  ${runBtn('Find missed labels', 'data-do="missed"' + noRun, 'Saves, then asks Claude Sonnet to look at the map for names outside the boxes (about 12k tokens of your plan, 20 s); they come in outlined in purple')}
  <button data-do="copyclaude"${tip('Copy request for the agent', 'Saves, then copies a request to untick retype on the title, banner and captions the script missed: paste it into the agent, then reopen the editor')}>Copy request for the agent</button>
  <button data-do="agentclaude"${tip('Send to agent', 'Saves, then puts the same request in the agent drawer, to send from there; the labels are read again when the run ends')}>Send to agent</button>
  <span class="note">${labels.length} labels, ${places} place names${found ? `, ${found} found not checked yet` : ''}${S.files['map-names.json'] ? `, ${labels.filter(flagged).length} names to look at` : ''}</span></div>`; break; }
      case 4: {
        const l = lettered(), m = l.filter(x => x.ink).length, old = l.filter(x => x.ink && stale(x)).length;
        const hand = l.filter(x => x.set && !x.spread && !x.height).length;
        h += `<div class="row">${runBtn('Measure and fit', 'data-do="measure"' + noRun, 'Saves, then fits every place name\'s type over the printed letters; names placed by hand keep their placement')}
  <button data-do="fitall"${hand ? '' : ' disabled'}${tip('Fit hand-placed too', 'Drops the hand placement on every place name, so each takes the fit. Undo with Ctrl+Z; save to keep it')}>Fit hand-placed too</button>
  <span class="note">${m} of ${l.length} lettered labels measured${old ? `, ${old} with a box moved since` : ''}, ${hand} placed by hand</span></div>`; break; }
      case 5:
        h += `<div class="row"><span class="note">Background is the original scan, preview on. Saved changes make step 6 out of date.</span></div>`; break;
      case 6:
        h += `<div class="row">${runBtn('Erase and letter', 'data-do="erase+letter"' + noRun)}${runBtn('Erase only', 'data-do="erase"' + noRun)}${runBtn('Letter only', 'data-do="letter"' + noRun)}</div>`; break;
      case 7: {
        const have = !!files[`prompt-${rd}.txt`], rf = roundFile(rd);
        h += `<div class="row">${roundInput()}<span class="note">next free is ${nextFree()}${rf ? `; <span class="bad">map-gemini-${rd} exists</span>` : ''}</span>
  <button data-run data-do="copyprompt"${noRun}${tip('Copy prompt', 'Copies the Gemini prompt for this round (writing it first if needed), to paste into a new Gemini chat')}>Copy prompt${have ? '' : ' (writes it first)'}</button>
  <button data-run data-do="agentagy"${noRun || (rf ? ' disabled' : '')}${tip('Send to agent', 'Writes the prompt if needed, then puts the request in the agent drawer as a run on agy (the example pair, this map and the prompt), to send from there; its picture becomes this round and Check runs on it')}>Send to agent</button>
  ${agyWatch ? `<span class="note">waiting for agy's round ${agyWatch.rd}...</span>` : ''}
  <button data-do="clearrounds"${S.rounds.length || Object.keys(files).some(k => /^(prompt|map-check)-\d+/.test(k)) ? '' : ' disabled'}${tip('Clear rounds', 'Deletes every Gemini round (its picture, prompt and check) and unticks reset, so the next round is round 1 again; the finished map-4k.webp and the earlier finishes stay')}>Clear rounds</button></div>
  <div class="row">${book === EXAMPLE_BOOK ? '' : EXAMPLE.map(([label, f], i) => `<figure class="pic"><img class="thumb" data-drag="${f}" src="/data/projectaon/${EXAMPLE_BOOK}/${f}" draggable="true"${tip(label, 'Drag this JPEG into the Gemini chat, or right-click and copy it')}><figcaption>${i + 1}. ${label}</figcaption></figure>`).join('')}
  ${files['map-2k-lettered.jpg'] ? `<figure class="pic"><img class="thumb" data-drag="work/map-2k-lettered.jpg" src="${at('map-2k-lettered.jpg')}?v=${mt('map-2k-lettered.jpg')}" draggable="true"${tip('This map', 'Drag this JPEG into the Gemini chat, or right-click and copy it. A 2048 px PNG with a long prompt was once refused; the JPEG goes through')}><figcaption>${book === EXAMPLE_BOOK ? '' : '3. '}This map</figcaption></figure>` : '<span class="bad">no map-2k-lettered.jpg yet: step 6</span>'}
  <span class="note"><b>Receive</b>: Ctrl+V Gemini's image anywhere here, drop the file, or</span> <input type="file" id="pick" accept="image/png,image/jpeg,image/webp"${tip('Receive', `Gemini's picture comes back by paste, drop or this file picker, saved as map-gemini-${rd}.*`)}></div>
  ${received ? `<div class="row">Received ${esc(received)}. <button class="primary" data-do="gotocheck">Go to Check</button></div>` : ''}`;
        break; }
      case 8: {
        const base_ = at(`map-check-${rd}/`);
        h += `<div class="row">${roundInput()}${runBtn('Check', 'data-do="check"' + noRun)}
  <button data-open="${base_}labels.png"${files[`map-check-${rd}/labels.png`] ? '' : ' disabled'}>Open labels.png</button>
  <button data-open="${base_}flags.png"${files[`map-check-${rd}/flags.png`] ? '' : ' disabled'}>Open flags.png</button>
  <button data-do="clearreset"${tip('Clear reset', 'Unticks reset on every label: do this before checking a new round')}>Clear reset</button>
  <span class="note">${labels.filter(l => l.reset).length} reset, ${labels.filter(l => l.fix).length} fix ticked</span></div>${checkHtml(rd)}`;
        break; }
      case 9: {
        // what Finish will set again, said before it runs (ADR 0004): ticked labels decide; with none
        // ticked, Gemini's names stand unless the box asks for every one
        const nReset = labels.filter(l => l.reset).length, nFix = labels.filter(l => l.fix).length;
        const nAll = labels.filter(l => l.retype || l.fix).length;
        const fixes = nFix ? ` and ${nFix} fix` : '';
        const will = nReset ? `Will set again: ${nReset} ticked reset${fixes}.`
          : finishAll ? `Will set again: all ${nAll} place names, over Gemini's own.`
          : nFix ? `Will set again: ${nFix} fix only; Gemini's place names stand.`
          : 'Upscale only: no names set again; Gemini\'s names stand.';
        h += `<div class="row">${roundInput()}${runBtn('Finish', 'data-do="finish"' + noRun)}
  <label class="note"><input type="checkbox" id="finishall"${finishAll ? ' checked' : ''}${nReset ? ' disabled' : ''}> Set every place name again</label>
  <button data-open="${at('map-4k-sheet.png')}"${files['map-4k-sheet.png'] ? '' : ' disabled'}>Open map-4k-sheet.png</button></div>
  <div class="row"><span class="note">${esc(will)}</span></div>${finishesHtml()}`; break; }
      case 10:
        h += `<div class="row">${runBtn('Import', 'data-do="import"' + noRun)}<a href="/" target="_blank" rel="noopener">Open the player</a></div>`; break;
    }
    h += aboutHtml(s.text) + logHtml(s.n);
    // the panel is rebuilt on every tick: keep it and step 8's list where they were scrolled
    const top = p.scrollTop, ckTop = p.querySelector('.checks')?.scrollTop;
    p.innerHTML = h;
    p.scrollTop = top;
    const ck = p.querySelector('.checks'); if (ck && ckTop != null) ck.scrollTop = ckTop;
    const fa = $('finishall'); if (fa) fa.onchange = () => { finishAll = fa.checked; renderPanel(); };
    const r = $('rnd'); if (r) r.onchange = async () => { curRound = Math.max(0, Math.floor(Number(r.value) || 0)); roundSet = true; renderPanel(); renderRail(); if (curStep === 8) await openStep(8); };
    // each thumbnail drags as its JPEG file, not a re-encoded picture
    p.querySelectorAll('img[data-drag]').forEach(th => th.addEventListener('dragstart', e => {
      try { e.dataTransfer.setData('DownloadURL', `image/jpeg:${th.dataset.drag.split('/').pop()}:${th.src}`); } catch (x) {} }));
    const pk = $('pick'); if (pk) pk.onchange = () => { if (pk.files[0]) upload(pk.files[0]); };
    p.querySelector('details.log')?.addEventListener('toggle', e => { logOpen = e.target.open; });
    p.querySelector('details.finishes')?.addEventListener('toggle', e => { finishesOpen = e.target.open; resize(); });
    p.querySelector('details.about')?.addEventListener('toggle', e => { aboutOpen = e.target.open; resize(); });
    resize();
  }
  $('panel').onclick = async e => {
    const t = e.target.closest('[data-tick]'); if (t) { tickCheck(Number(t.dataset.tick)); return; }
    const c = e.target.closest('[data-ck]'); if (c) { select(Number(c.dataset.ck), true); renderPanel(); return; }
    const o = e.target.closest('[data-open]'); if (o) { showPic(o.dataset.open + '?' + Date.now(), o.dataset.open.split('/').pop()); return; }
    const th = e.target.closest('img.thumb'); if (th) { showPic(th.src, th.nextElementSibling?.textContent || ''); return; }
    const rs = e.target.closest('[data-restore]'); if (rs) return restoreFinish(rs.dataset.restore);
    const fv = e.target.closest('[data-fin]'); if (fv) { await setBg(fv.dataset.fin); draw(); renderPanel(); return; }
    const b = e.target.closest('[data-do]'); if (!b || b.disabled) return;
    const what = b.dataset.do;
    if (what === 'clearreset') { clearReset(); renderPanel(); return; }
    if (what === 'fitall') return fitAll();
    if (what === 'copyclaude') return copyClaude();
    if (what === 'agentclaude') return copyClaude(true);
    if (what === 'gotocheck') return openStep(8);
    if (what === 'checked' || what === 'unchecked') return markChecked(what === 'checked');
    if (busy) return;
    if (what === 'copyprompt') return copyPrompt(b);
    if (what === 'agentagy') return sendAgy(b);
    if (what === 'clearrounds') return clearRounds();
    await doStep(what, b);
  };

  // step 8: Check's findings (map-check-<n>/check.json), a row per label to look at, which selects it
  // and ticks reset (a place name) or fix (a kept label). The OCR is a hint only: labels.png decides
  let checkRes = { key: '', list: null };
  function checkHtml(rd) {
    const k = `map-check-${rd}/check.json`, key = mt(k) ? k + mt(k) : '';
    if (checkRes.key !== key) {
      checkRes = { key, list: null };
      if (key) fetch(`${at(k)}?t=${mt(k)}`, { cache: 'no-store' }).then(r => r.json()).catch(() => [])
        .then(list => { if (checkRes.key === key) { checkRes.list = list; if (curStep === 8) renderPanel(); } });
    }
    const list = checkRes.list;
    if (!list) return '';
    if (!list.length) return '<div class="row note">The OCR read every label as listed.</div>';
    return `<div class="row note">The OCR flags ${list.filter(f => f.i != null).length} labels: click one to go to it.</div><div class="checks">` + list.map(f => {
      if (f.i == null) return `<div class="ck note"><span class="n">+</span>not in the list: ${esc(f.got)} at ${f.box.join(', ')}</div>`;
      const l = labels[f.i]; if (!l) return '';
      const tk = l.retype ? 'reset' : 'fix';
      const how = f.kind === 'reads' ? `reads ${f.ratio} as ${esc(f.got)}` : f.kind === 'eye' ? `small: by eye (OCR ${esc(f.got)})` : 'missing';
      return `<div class="ck${f.i === sel ? ' sel' : ''}" data-ck="${f.i}"><span class="n">${f.i}</span>${esc(l.text || '(empty)')} <span class="note">${how}</span>`
        + `<button data-tick="${f.i}" class="${l[tk] ? 'on' : ''}" title="${tk === 'reset' ? 'Set this place name again at 4K' : 'Clear this kept label and set it in the map font at 4K'}">${l[tk] ? tk + ' ✓' : tk}</button></div>`;
    }).join('') + '</div>';
  }
  function tickCheck(i) {
    const l = labels[i]; if (!l) return;
    const tk = l.retype ? 'reset' : 'fix';
    push(); if (l[tk]) delete l[tk]; else l[tk] = true;
    select(i, true); afterEdit();
  }

  // step 7: back to round 1 (owner: more rounds only help when each is to be kept). Reset ticks belong
  // to the round just checked, so they go too; fix stays, as it does across rounds
  async function clearRounds() {
    const n = S.rounds.length;
    if (!(await ask(`Delete ${n ? `all ${n} Gemini round(s)` : 'the round files'} (pictures, prompts and checks) and untick reset, so the next round is round 1? This cannot be undone; map-4k.webp stays.`, 'Clear rounds'))) return;
    busy = true;
    const r = await api('clear-rounds', { method: 'POST' });
    busy = false;
    if (r.status !== 200) { msg('Clear failed: ' + (r.j.error || r.status), 6000); return; }
    if (labels.some(l => l.reset)) { clearReset(); await save(); }
    received = null; roundSet = false; curRound = 1;
    await refreshState(); renderPanel();
    msg(`Cleared ${r.j.cleared} file(s): the next round is 1`, 5000);
  }

  // step 9: every finish kept (work/map-4k-backups/, named by round and when made), the current first; a row
  // shows its map, Restore makes it map-4k.webp again (the current one kept first)
  let finishesOpen = false;
  const madeText = m => m ? `${m.slice(0, 4)}-${m.slice(4, 6)}-${m.slice(6, 8)} ${m.slice(9, 11)}:${m.slice(11, 13)}` : '';
  function finishesHtml() {
    const f = S.finish || { current: null, backups: [] };
    if (!f.current && !f.backups.length) return '';
    const shown = $('bg').value;
    const row = (key, label, sheet, restore) => `<div class="row">
  <button data-fin="${esc(key)}"${shown === key ? ' class="on"' : ''} title="Show this map below">${esc(label)}</button>
  ${sheet ? `<button data-open="${at(sheet)}">Sheet</button>` : ''}${restore ? `<button data-restore="${esc(restore)}">Restore</button>` : ''}</div>`;
    const cur = f.current ? row('map-4k.webp', `Current: round ${f.current.round}, ${madeText(f.current.made)}`, S.files['map-4k-sheet.png'] && 'map-4k-sheet.png', '') : '';
    const old = f.backups.map(b => row(`map-4k-backups/${b.name}`, `Round ${b.round}, ${madeText(b.made)}`, b.sheet && `map-4k-backups/${b.name.slice(0, -5)}-sheet.png`, b.name)).join('');
    return `<details class="finishes"${finishesOpen ? ' open' : ''}><summary>Earlier finishes (${f.backups.length})</summary>${cur}${old}</details>`;
  }
  async function restoreFinish(name) {
    const b = (S.finish?.backups || []).find(x => x.name === name); if (!b) return;
    if (!(await ask(`Make round ${b.round} (${madeText(b.made)}) map-4k.webp again? The current map is kept in this list. Import (step 10) to see it in the player.`, 'Restore'))) return;
    busy = true;
    const r = await api(`restore-4k?name=${encodeURIComponent(name)}`, { method: 'POST' });
    busy = false;
    if (r.status !== 200) { msg('Restore failed: ' + (r.j.error || r.status), 6000); return; }
    await refreshState(); renderPanel();
    await setBg('map-4k.webp'); draw(); renderPanel();
    msg(`Round ${b.round} restored: import (step 10) to see it in the player`, 5000);
  }

  // ---------- running ----------
  async function api(path, opts) {
    try {
      const r = await fetch(`/api/map/${encodeURIComponent(book)}/${path}`, opts);
      return { status: r.status, j: await r.json().catch(() => ({})) };
    } catch (e) { return { status: 0, j: { error: String(e.message || e) } }; }
  }
  // after an await (a save, a fetch) the browser may refuse the clipboard:
  // copy through a selection instead
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); }
    catch (e) {
      const ta = Object.assign(document.createElement('textarea'), { value: t });
      document.body.append(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove();
      if (!ok) throw e;
    }
  }
  // what Untick captions cannot be sure of is a judgement, so it goes to Claude Code by hand
  async function copyClaude(agent = false) {
    if (snap() !== savedJson && !(await save())) return;  // Claude edits the saved file
    const t = `Map editor, step 3, book ${book}: in maps/${book}/labels.json, untick "retype" on every label that is not a place name (the title, banner, panel captions, key and scale wording, which Gemini copies as drawn), and check that the labels already unticked are not place names. Start from the script: uv run --project tools python tools/map_labels.py retype maps/${book}/labels.json (the editor's Untick captions) unticks what is surely not a place name and lists it by index; judge what it missed. Judge from the wording and the boxes only: do not open the map image. If a label could be either, leave it as it is and ask me. Change only the retype ticks: no wording, boxes or other fields. Write the file back in its current format, then list what you changed by index.`;
    if (agent) {  // the agent drawer (ADR 0048): the request waits in its box for Send; its labels read again after
      if (!window.lwAgent) { msg('The agent drawer did not load: reload the page', 5000); return; }
      window.lwAgent.put(t, { onEnd: () => { if (!signal.aborted) reloadLabels(); } });
      return;
    }
    try { await copyText(t); msg('Request copied: paste it into the agent, then reopen the editor', 5000); }
    catch (e) { msg('Copy failed: ' + e.message, 6000); }
  }
  async function markChecked(on) {  // step 3 is the one step no script marks done
    if (on && snap() !== savedJson && !(await save())) return;
    const r = await api('checked' + (on ? '' : '?undo=1'), { method: 'POST' });
    if (r.status !== 200) { msg('Could not mark step 3: ' + (r.j.error || r.status), 6000); return; }
    await refreshState(); renderPanel();
  }
  function setBusy(on, btn, label) {
    busy = on; host.classList.toggle('busy', on);
    if (btn) btn.classList.toggle('spin', on);
    $('job').textContent = on ? 'running: ' + label + '...' : '';
  }
  // one script step on the server: {ok, code, out}
  async function runOne(step, q = '') {
    const r = await api(`run/${step}${q}`, { method: 'POST' });
    if (r.status !== 200) return { ok: false, code: r.status, out: (r.j.error || 'request failed') + (r.status === 409 ? '' : '') };
    return { ok: r.j.code === 0, code: r.j.code, out: r.j.out || '' };
  }
  async function doStep(what, btn) {
    const s = curStep, rd = curRound;
    if (dirtyNow() && !(await save())) return;
    let seq = what.split('+'), q = '';
    if (what === 'draft' && S.files['labels.json']) {
      if (!(await ask('Replace the label list with a new OCR draft? The old one is kept as labels.json.bak.', 'Replace'))) return;
      q = '?force=1';
    }
    if (['prompt', 'check', 'finish'].includes(what)) q = `?round=${rd}`;
    if (what === 'finish' && finishAll && !labels.some(l => l.reset)) q += '&all=1';
    if (what === 'finish' && S.files['map-4k.webp'] && !(await ask('map-4k.webp exists and will be replaced; it is kept under Earlier finishes. Go on?', 'Replace'))) return;
    setBusy(true, btn, what);
    let all = { code: 0, out: '' };
    for (const st of seq) {
      const r = await runOne(st, q);
      all.out += (all.out ? '\n' : '') + r.out; all.code = r.code;
      if (!r.ok) break;
    }
    setBusy(false, btn);
    logs[s] = all;
    if (['draft', 'retype', 'measure', 'missed'].includes(what)) { await loadLabels(); refresh(); }
    await refreshState();
    if (what === 'names') { renderList(); renderForm(); draw(); }  // the open label's form shows the new finding too
    if (curStep === s) { renderPanel(); await reloadBgAfter(what); }
    msg(all.code ? `${what} failed (exit ${all.code}); see the log` : `${what} done`, all.code ? 6000 : 2500);
    return all;
  }
  const dirtyNow = () => snap() !== savedJson;
  async function reloadBgAfter(what) {
    const s = STEPS[curStep - 1];
    const want = { upscale: 'map-2k.png', erase: 'map-2k-erased.jpg', letter: 'map-2k-lettered.jpg', 'erase+letter': 'map-2k-lettered.jpg',
      check: `map-check-${curRound}/aligned.png`, finish: 'map-4k.webp' }[what];
    await setBg(want || $('bg').value);
    if (['upscale', 'draft'].includes(what)) fit();
    draw();
  }

  // ---------- Gemini hand-off ----------
  // the round's prompt, written again after the labels or the book's style changed, but never once the round
  // has its picture: then the prompt is the record of what made it
  async function ensurePrompt(rd) {
    if (dirtyNow() && !(await save())) return false;
    const pm = mt(`prompt-${rd}.txt`);
    if (!pm || (!roundFile(rd) && (pm < mt('labels.json') || pm < (mt('style.txt') || 0)))) {
      const r = await runOne('prompt', `?round=${rd}`);
      logs[7] = r;
      if (!r.ok) { msg('Could not write the prompt', 6000); return false; }
      await refreshState();
    }
    return true;
  }
  async function copyPrompt(btn) {
    const rd = curRound;
    setBusy(true, btn, 'prompt');
    try {
      if (!(await ensurePrompt(rd))) return;
      const t = await (await fetch(`${at(`prompt-${rd}.txt`)}?${Date.now()}`)).text();
      await copyText(t);
      msg(`Prompt for round ${rd} copied (${t.length} characters)`);
    } catch (e) { msg('Copy failed: ' + e.message, 6000); }
    finally { setBusy(false, btn); renderPanel(); }
  }
  // Send to agent (ADR 0004, ADR 0048): the request goes in the agent drawer as a run on agy, waiting for Send; its
  // picture, once it has stopped growing, is taken as the round and Check runs on it. The watch survives a reload of
  // this tab only (sessionStorage): another dashboard tab must not take the picture and check it twice
  const AGY_KEY = 'lw-agy-watch';
  let agyWatch = null;  // {book, rd, size, mtime, until}
  async function sendAgy(btn) {
    const rd = curRound;
    if (roundFile(rd)) { msg(`map-gemini-${rd} exists: pick a free round`, 5000); return; }
    setBusy(true, btn, 'prompt');
    let r;
    try {
      if (!(await ensurePrompt(rd))) return;
      r = await api(`agy/${rd}`, { method: 'POST' });
    } finally { setBusy(false, btn); }
    if (r.status !== 200) { msg('Send to agent: ' + (r.j.error || r.status), 7000); renderPanel(); return; }
    if (!window.lwAgent) { msg('The agent drawer did not load: reload the page', 5000); return; }
    // a run that fails leaves no picture; one that ends well is followed until its picture is taken
    window.lwAgent.put(r.j.text, { agent: 'agy', onEnd: ({ ok }) => {
      if (!ok && agyWatch?.rd === rd && !roundFile(rd)) stopAgy(`agy stopped without a picture for round ${rd}`);
    } });
    watchAgy({ book, rd, until: Date.now() + 40 * 60 * 1000 });
    msg(`Round ${rd}'s request is in the agent drawer, on agy: press Send there. Check runs when its picture arrives`, 7000);
  }
  function watchAgy(w) {
    agyWatch = w;
    try { sessionStorage.setItem(AGY_KEY, JSON.stringify(w)); } catch (e) { /* not kept over a reload */ }
    renderPanel();
    clearTimeout(watchAgy.timer);
    watchAgy.timer = setTimeout(tickAgy, 4000);
  }
  function stopAgy(text) {
    agyWatch = null; clearTimeout(watchAgy.timer);
    try { sessionStorage.removeItem(AGY_KEY); } catch (e) { /* nothing kept */ }
    if (text) msg(text, 7000);
    renderPanel();
  }
  async function tickAgy() {
    const w = agyWatch; if (!w || w.book !== book) return;
    if (Date.now() > w.until) return stopAgy(`No picture from agy for round ${w.rd} after 30 minutes; bring it back by hand`);
    const r = await api(`agy/${w.rd}`);
    // taken only once two looks agree: agy may still be writing it
    if (r.status === 200 && r.j.size && r.j.size === w.size && r.j.mtime === w.mtime) {
      const t = await api(`agy/${w.rd}/take`, { method: 'POST' });
      if (t.status !== 200) return stopAgy('Could not take agy\'s picture: ' + (t.j.error || t.status));
      stopAgy();
      received = t.j.saved; roundSet = true; curRound = w.rd;
      await refreshState();
      msg(`Saved ${t.j.saved} from agy (${Math.round(t.j.size / 1024)} KB): checking`, 4000);
      await openStep(8);
      await doStep('check');
      return;
    }
    if (r.status === 200) { w.size = r.j.size; w.mtime = r.j.mtime; }
    watchAgy(w);
  }
  function resumeAgy() {
    let w = null;
    try { w = JSON.parse(sessionStorage.getItem(AGY_KEY)); } catch (e) { /* none */ }
    if (w && w.book === book && Number.isInteger(w.rd)) watchAgy(w);
  }

  const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
  async function upload(file) {
    const type = TYPES[file.type.replace('image/', '')] || TYPES[(file.name.split('.').pop() || '').toLowerCase()];
    if (!type) { msg('Not a PNG, JPEG or WebP image', 5000); return; }
    if (file.size > 30 * 1024 * 1024) { msg('Over 30 MB', 5000); return; }
    const n = curRound;
    const send = force => api(`gemini/${n}${force ? '?force=1' : ''}`, { method: 'POST', headers: { 'Content-Type': type }, body: file });
    let r = await send(false);
    if (r.status === 409) {
      if (!(await ask(`map-gemini-${n} already exists. Replace it?`, 'Replace'))) return;
      r = await send(true);
    }
    if (r.status !== 200) { msg('Upload failed: ' + (r.j.error || r.status), 7000); return; }
    received = r.j.saved; roundSet = true;
    await refreshState();
    if (curStep !== 7) await openStep(7); else renderPanel();
    await setBg(r.j.saved); draw();
    msg(`Saved ${r.j.saved} (${Math.round(r.j.size / 1024)} KB)`);
  }
  on(window, 'paste', e => {
    if (curStep !== 7 || typing() || !keys.owns(e)) return;
    const f = [...(e.clipboardData?.files || [])].find(x => x.type.startsWith('image/'));
    if (f) { e.preventDefault(); upload(f); }
  });
  const hasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  on(window, 'dragover', e => { if (shown() && hasFiles(e)) { e.preventDefault(); $('dropmark').style.display = 'block'; } });
  on(window, 'dragleave', e => { if (!e.relatedTarget) $('dropmark').style.display = 'none'; });
  on(window, 'drop', async e => {
    $('dropmark').style.display = 'none';
    if (!shown() || !hasFiles(e)) return;
    e.preventDefault();
    const f = [...e.dataTransfer.files].find(x => /^image\/(png|jpeg|webp)$/.test(x.type));
    if (!f) { msg('Drop a PNG, JPEG or WebP image', 4000); return; }
    if (curStep !== 7) await openStep(7);
    upload(f);
  });

  // what is in view, for the agent drawer (admin/chat/where.js, through the dashboard): the step, the round, the label
  const where = () => {
    const s = curStep ? STEPS[curStep - 1] : null, l = labels[sel];
    return [`map editor, book ${book}`, s ? `step ${s.n} ${s.short}` : 'no step open',
      s && s.n >= 7 && s.n <= 9 ? `round ${activeRound()}` : '',
      l ? `label ${sel} "${wording(l).slice(0, 40)}"` : `${labels.length} labels, none selected`,
      snap() !== savedJson ? 'unsaved changes' : ''].filter(Boolean).join(', ');
  };
  on(window, 'resize', resize);
  // the side trays, slid out or in
  function toggleTray(side, on) {
    const app = $('app'), cls = side === 'left' ? 'noleft' : 'noright';
    const hide = on === undefined ? !app.classList.contains(cls) : !on;
    app.classList.toggle(cls, hide);
    const b = $(side === 'left' ? 'trayl' : 'trayr'), name = side === 'left' ? 'labels' : 'tools';
    b.innerHTML = (side === 'left') === hide ? '&#8250;' : '&#8249;';
    b.title = `${hide ? 'Show' : 'Hide'} the ${name} tray (${side === 'left' ? '[' : ']'})`;
  }
  $('trayl').onclick = () => toggleTray('left');
  $('trayr').onclick = () => toggleTray('right');
  // both start slid out, so the map opens at full width
  toggleTray('left', false); toggleTray('right', false);
  const ro = new ResizeObserver(resize); ro.observe(cv);
  resize();
  init();
  // the console's way in, for checking the editor in the browser
  window.__ed = { get labels() { return labels; }, select, save };
  // the labels again after an agent edited them (Send to agent at step 3)
  async function reloadLabels() { await loadLabels(); await refreshState(); refresh(); renderPanel(); }

  return {
    dirty: () => snap() !== savedJson,  // asked by the dashboard before it closes the editor
    where,
    owns: keys.owns,
    unmount() {
      abort.abort(); ro.disconnect();
      clearTimeout(msg.t); clearTimeout(watchAgy.timer);
      if (window.__ed?.save === save) delete window.__ed;
      host.replaceChildren();
    },
  };
}
