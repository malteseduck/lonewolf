/* Send to Herdr (ADR 0036): a prompt sent to Claude Code in the book's Herdr Desktop space, beside Copy prompt.
   A dialog offers a new tab or an idle Claude tab already there; a small panel then follows the tab's state and
   the end of its screen through /api/admin/herdr (tools/serve.py, tools/herdr.py). Used by the dashboard, the
   picture sheet and the map editor; its colours are the custom properties those pages share. */

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const $ = (s) => document.querySelector(s);
const STYLE = `
#hd-ask, #hd-sure { background: var(--page) var(--parch, none) center / cover; color: var(--ink, var(--text)); box-shadow: var(--scorch); border: 0; border-radius: 3px; }
#hd-ask, #hd-sure { width: min(460px, 90vw); padding: 18px 22px; }
#hd-ask h2, #hd-sure h2 { margin: 0 0 10px; font-size: 18px; }
#hd-sure menu { display: flex; justify-content: flex-end; gap: 8px; margin: 14px 0 0; padding: 0; }
#hd-ask .opts { display: flex; flex-direction: column; gap: 6px; }
#hd-ask .opts button { text-align: left; }
#hd-ask .hint, #hd-panel .hint { color: var(--dim); font-size: 12px; }
#hd-ask menu { display: flex; justify-content: flex-end; margin: 14px 0 0; padding: 0; }
/* the panel is the job log's dark console (.log in admin.css; the same tones here for the map editor, which
   does not load it), as large: the screen is a terminal's, laid out for its width */
#hd-panel.log { position: fixed; left: 40px; right: 40px; bottom: 30px; top: auto; height: 72vh; max-height: none; z-index: 20;
  display: flex; flex-direction: column; background: #0f0a07; color: #e0d4b6; color-scheme: dark;
  border: 1px solid var(--line, #4a3a26); border-radius: 6px; box-shadow: 0 8px 30px rgba(0, 0, 0, .6); }
#hd-panel[hidden] { display: none; }
#hd-panel .bar { display: flex; gap: 12px; align-items: center; padding: 6px 10px; border-bottom: 1px solid var(--line-lo, #31261a); }
#hd-panel .bar b { flex: 1; }
#hd-panel .bar .hd-st { white-space: nowrap; color: var(--dim, #9a8c70); font-size: 12px; }
#hd-panel pre { flex: 1; margin: 0; padding: 8px 12px; overflow: auto; font: 12px/1.35 Consolas, monospace; color: #cfc4a8; white-space: pre; }
#hd-panel form { display: flex; gap: 8px; align-items: flex-end; padding: 8px 10px; border-top: 1px solid var(--line-lo, #31261a); }
#hd-panel textarea { flex: 1; resize: vertical; min-height: 2.6em; max-height: 30vh; font: 13px/1.35 Consolas, monospace;
  background: #1a120c; color: #e0d4b6; border: 1px solid var(--line, #4a3a26); border-radius: 4px; padding: 6px 8px; }
`;
const CHAR = 0.55;  // Consolas' advance, in em

// the terminal's rows keep their own line breaks: the font shrinks (to 8px at least) until the widest fits
function fit(pre) {
  const cols = Math.max(1, ...pre.textContent.split('\n').map((l) => l.trimEnd().length));
  const room = pre.clientWidth - 24;
  pre.style.fontSize = `${Math.max(8, Math.min(13, room / (cols * CHAR)))}px`;
}

async function api(path, opts) {
  try {
    const r = await fetch(`/api/admin/herdr${path}`, { cache: 'no-store', ...opts });
    return { ok: r.ok, j: await r.json().catch(() => ({})) };
  } catch (e) { return { ok: false, j: { error: String(e.message || e) } }; }
}

function build() {
  if ($('#hd-ask')) return;
  document.head.insertAdjacentHTML('beforeend', `<style>${STYLE}</style>`);
  document.body.insertAdjacentHTML('beforeend', `<dialog id="hd-ask"><h2>Send to Herdr</h2><div class="opts"></div>
    <p class="hint"></p><menu><button id="hd-cancel">Cancel</button></menu></dialog>
    <dialog id="hd-sure"><h2>Close the tab?</h2><p></p><menu><button value="">Keep it</button> <button value="yes">Close it</button></menu></dialog>
    <div id="hd-panel" class="log" hidden><div class="bar"><b></b><span class="hd-st hint"></span>
      <button id="hd-hide" title="Hide this panel; the tab stays in Herdr and is still followed">Hide</button>
      <button id="hd-close" title="Close the tab in Herdr (and the book's space with its last tab)">Close</button></div><pre></pre>
      <form id="hd-reply"><textarea rows="2" placeholder="Reply to Claude: Enter sends, Shift+Enter starts a new line; a number answers the choice it shows"></textarea>
      <button id="hd-send">Send</button><button type="button" id="hd-stop" title="Claude's stop key (Esc): its turn ends, the tab stays">Stop</button></form></div>`);
  $('#hd-cancel').onclick = () => $('#hd-ask').close('');
  $('#hd-sure').onclick = (e) => { const b = e.target.closest('button'); if (b) $('#hd-sure').close(b.value); };
  // hiding keeps following the tab, so its page still hears when Claude finishes
  $('#hd-hide').onclick = () => { $('#hd-panel').hidden = true; keep({ ...kept(), hidden: true }); };
  $('#hd-close').onclick = () => closeTab();
  $('#hd-reply').onsubmit = (e) => { e.preventDefault(); replyTab(); };
  $('#hd-reply textarea').onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); replyTab(); } };
  $('#hd-stop').onclick = () => replyTab(true);
}

const bookOf = (f) => f.book || (/^LW (\S+)/.exec(f.label || '') || [])[1];

/* The owner's own line to the followed tab (or its stop key): then followed afresh, so the page hears again
   when Claude has finished this turn. */
async function replyTab(stopIt = false) {
  const f = kept(), p = $('#hd-panel'), box = $('#hd-reply textarea'), text = box.value;
  if (!f || (!stopIt && !text.trim())) return;
  const { ok, j } = await api(stopIt ? '/stop' : '/reply', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ book: bookOf(f), terminal: f.t, text }) });
  if (!ok) { p.querySelector('.hd-st').textContent = j.error || 'not sent'; return; }
  if (!stopIt) box.value = '';
  follow(f.t, f.label, follow.onDone, { book: bookOf(f) });
}

// Close: the followed tab closed in Herdr, its Claude ended (asked first while it works), the panel with it
async function closeTab() {
  const f = kept(), p = $('#hd-panel');
  if (!f) { p.hidden = true; return; }
  if (['working', 'starting'].includes(p.dataset.state)) {
    const dlg = $('#hd-sure');
    dlg.querySelector('p').textContent = `Claude is still working in ${f.label}. Closing ends it there.`;
    dlg.returnValue = '';
    const yes = await new Promise((done) => { dlg.onclose = () => done(dlg.returnValue === 'yes'); dlg.showModal(); });
    if (!yes) return;
  }
  const { ok, j } = await api('/close', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ book: bookOf(f), terminal: f.t }) });
  if (!ok && !/no tab/.test(j.error || '')) {  // already gone in Herdr: nothing left to close
    p.querySelector('.hd-st').textContent = `could not close: ${j.error || 'no answer'}`;
    return;
  }
  clearTimeout(follow.timer);
  p.hidden = true;
  keep(null);
}

// the followed tab, kept across a reload of the page (this browser only; lost, the panel just is not reopened)
const KEEP = 'lw-herdr-follow';
const kept = () => { try { return JSON.parse(localStorage.getItem(KEEP)) || null; } catch { return null; } };
const keep = (f) => { try { if (f) localStorage.setItem(KEEP, JSON.stringify(f)); else localStorage.removeItem(KEEP); } catch { /* not kept */ } };

// where to send: 'new' or a terminal, or '' for none
function choose(book, step, claudes) {
  const dlg = $('#hd-ask');
  dlg.querySelector('.opts').innerHTML = `<button data-to="new">New tab "${esc(step)}" in LW ${esc(book)}</button>` +
    claudes.map((c) => {
      const free = c.status === 'idle' || c.status === 'done';
      return `<button data-to="${esc(c.terminal)}"${free ? '' : ' disabled'}>Tab "${esc(c.tab)}" (${esc(c.terminal)}): ${free ? 'waiting' : esc(c.status || 'starting')}</button>`;
    }).join('');
  dlg.querySelector('.hint').textContent = 'A new tab starts Claude Code in the project and sends the prompt once it is ready.';
  return new Promise((done) => {
    dlg.querySelector('.opts').onclick = (e) => { const b = e.target.closest('button[data-to]'); if (b) dlg.close(b.dataset.to); };
    dlg.onclose = () => done(dlg.returnValue);
    dlg.returnValue = '';
    dlg.showModal();
  });
}

/* Follows the tab until Claude has finished the prompt (working, then waiting again), then calls onDone once
   and slows down; the panel shows the screen while it is open. */
function follow(t, label, onDone, was = {}) {
  const p = $('#hd-panel');
  p.hidden = !!was.hidden;
  p.querySelector('b').textContent = `${label} → ${t}`;
  clearTimeout(follow.timer);
  follow.onDone = onDone;
  let worked = !!was.worked, told = !!was.told;
  const book = bookOf({ book: was.book, label });
  const save = () => keep({ t, label, book, worked, told, hidden: p.hidden });
  save();
  const tick = async () => {
    const { ok, j } = await api(`/${t}`);
    if (j.state === 'working') worked = true;
    else if (worked && !told && (j.state === 'idle' || j.state === 'done')) {
      told = true;
      try { onDone?.(label); } catch { /* the page's own refresh */ }
    }
    if (told && p.hidden) return keep(null);  // finished and nobody watching: stop
    save();
    const pre = p.querySelector('pre'), atEnd = pre.scrollTop + pre.clientHeight >= pre.scrollHeight - 4;
    if (!ok || j.phase === 'failed') {
      p.querySelector('.hd-st').textContent = 'failed';
      pre.textContent = j.error || 'Herdr did not answer';
      return keep(null);
    }
    p.dataset.state = j.phase === 'starting' ? 'starting' : j.state || '';
    // a reply waits while Claude works or starts; Stop only has a turn to end then (or a dialog to leave)
    $('#hd-send').disabled = ['working', 'starting'].includes(p.dataset.state);
    $('#hd-stop').disabled = !['working', 'blocked'].includes(p.dataset.state);
    p.querySelector('.hd-st').textContent = j.phase === 'starting' ? 'starting Claude...' : j.state || '';
    pre.textContent = j.text || '';
    fit(pre);
    if (atEnd) pre.scrollTop = pre.scrollHeight;
    follow.timer = setTimeout(tick, j.state === 'working' || j.phase === 'starting' ? 2000 : 5000);
  };
  tick();
}

/* The prompt to Claude in Herdr: {book: code, step: the tab's name, text, onDone: called once Claude has
   finished it, for the page to reload its status}. Returns a line for the page's own toast, or '' when
   cancelled. */
export async function sendToHerdr({ book, step, text, onDone }) {
  build();
  const { ok, j } = await api('');
  if (!ok || !j.found || j.error) return `Herdr: ${j.error || 'not found'}`;
  const space = (j.spaces || []).find((s) => s.name === `LW ${book}`);
  const to = await choose(book, step, space?.claudes || []);
  if (!to) return '';
  const r = await api('/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ book, step, text, to }) });
  if (!r.ok) return `Herdr: ${r.j.error || 'could not send'}`;
  follow(r.j.terminal, `LW ${book} · ${step}`, onDone, { book });
  return r.j.phase === 'starting' ? 'Starting Claude in Herdr; the prompt follows once it is ready' : 'Sent to Claude in Herdr';
}

/* A tab the page opened itself (the map editor's agy repaint): the same panel follows it. */
export function followHerdr({ book, terminal, label, onDone }) {
  build();
  follow(terminal, label, onDone, { book });
}

/* After a reload: the tab followed before it, panel and all, with the same onDone(label). */
export function resumeHerdr(onDone) {
  const f = kept();
  if (!f || !/^t[0-9a-z]{1,8}$/.test(f.t)) return keep(null);
  build();
  follow(f.t, String(f.label || ''), onDone, f);
}
