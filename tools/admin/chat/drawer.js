/* The agent drawer's markup and styles, added to the page on import (ADR 0048). Replaces SunDog's
   `dash/src/components/ChatDrawer.astro`: the same frame (a header that always says where the conversation stands,
   a scrolling transcript, a composer that stays put at the bottom so Stop is reachable however far the transcript
   has been scrolled), without tasks, the runs list, the skills list or docking. Restyled as the dashboard's loose
   parchment sheet (ADR 0021).

   Every dashboard page and the map editor load this with one line (`<script type="module" src=".../drawer.js">`).
   It adds its elements once, starts the client (client.js) and hangs the page API on `window.lwAgent`:
     lwAgent.open()                          open the drawer
     lwAgent.close(), lwAgent.isOpen()       close it (as a tap away from it does on a touch screen), ask
     lwAgent.put(text, { agent, onEnd })     place text in the box (never sends, rule 7), pick the agent ('claude' or
                                             'agy'), call onEnd({ ok }) once when the run of the next Send ends
     lwAgent.onRunEnd(fn)                    fn({ ok }) at the end of every run on this page
   A page (or a sheet in a frame) may also set `window.lwWhere = () => 'text'` to say what is in view; it goes with
   each message (where.js).

   A page inside an iframe of a page that already has the drawer (the dashboard shows the
   sheets not yet mounted in it that way, ADR 0021) adds nothing: it reuses its parent's `lwAgent`, so there is one drawer, one conversation and
   one Ctrl+K. A page opened on its own gets its own.

   The look uses the dashboard's custom properties with fallbacks, because the map editor does not load admin.css. */
import { startClient } from './client.js';
import { startUsage } from './usage.js';
import { watchTapsAway } from './input.js';

const MARKUP = `
<aside id="chat-drawer" class="chat-drawer" hidden aria-label="Agent">
  <div class="chat-head">
    <div class="chat-head-name">
      <strong>Agent</strong>
      <span id="chat-status" class="chat-status" role="status" aria-live="polite">
        <span id="chat-dot" class="chat-dot chat-dot-ready"></span>
        <span id="chat-status-text">Ready</span>
      </span>
    </div>
    <div class="chat-usage" aria-label="Claude plan usage"></div>
    <div class="chat-head-buttons">
      <button type="button" id="chat-new" title="Start a new conversation">New</button>
      <button type="button" id="chat-hide" aria-label="Hide the agent; the conversation is kept" title="Hide the agent. The conversation is kept; bring it back with the Agent tab or Ctrl+K.">Hide &rsaquo;</button>
    </div>
  </div>

  <div id="chat-scroll" class="chat-scroll">
    <div id="chat-items" class="chat-items"></div>
    <p id="chat-empty" class="chat-empty">Ask the agent about this page, or press an Agent button on the page. Nothing is sent until you press Send. The agent runs in this repository.</p>
  </div>

  <button type="button" id="chat-jump" class="chat-jump" hidden>New content below</button>

  <div class="chat-foot">
    <div id="chat-after" class="chat-after"></div>
    <div id="chat-queue" class="chat-queue" aria-live="polite" hidden></div>
    <div id="chat-attach" class="chat-attach" hidden></div>
    <div id="chat-agent-chip" class="chat-chip" hidden><span>on agy</span><button type="button" id="chat-agent-off" aria-label="Use Claude again" title="Back to Claude">&times;</button></div>
    <textarea id="chat-text" class="chat-text" rows="1" placeholder="Message the agent" aria-label="Message"></textarea>
    <div class="chat-buttons">
      <select id="chat-model" aria-label="Model" title="The model for the next message">
        <option value="">Default model</option>
        <option value="fable">Fable</option>
        <option value="opus">Opus</option>
        <option value="sonnet">Sonnet</option>
        <option value="haiku">Haiku</option>
      </select>
      <span class="chat-spacer"></span>
      <button type="button" id="chat-stop" class="chat-stop" disabled>Stop</button>
      <button type="button" id="chat-send" class="chat-send">Send</button>
    </div>
  </div>
</aside>

<div class="chat-side">
<button type="button" id="chat-open" class="chat-tab" aria-controls="chat-drawer" aria-expanded="false" title="Open the agent (Ctrl+K)">
  <span>Agent</span>
  <span id="chat-tab-dot" class="chat-dot chat-dot-ready"></span>
</button>
</div>

<button type="button" id="chat-ask" class="chat-ask" hidden title="Put the selected text in the agent's box, then type your question">Ask about this</button>
`;

const STYLE = `
/* the agent drawer (tools/admin/chat/drawer.js): a loose parchment sheet at the right edge, above the page's charred rim */
.chat-drawer, .chat-side, .chat-ask { --c-ink: var(--ink, #33231a); --c-dim: var(--ink-dim, #6b553c); --c-faint: var(--ink-faint, #94805f); --c-line: var(--line, rgba(51, 35, 26, .42)); --c-blood: var(--blood, #7d1d14); --c-btn: var(--btn, rgba(255, 248, 226, .38)); --c-btn-line: var(--btn-line, rgba(51, 35, 26, .45)); --c-btn-hi: var(--btn-hi, #7d1d14); --c-bronze: var(--bronze, #6a4a1e); --c-bronze-hi: var(--bronze-hi, #4a2c14); --c-page: var(--page, #dccb9f);
  /* the dashboard's loose sheet (admin.css .sheet, dialog): its own parchment, its edges scorched */
  --burn: 70px; --c-scorch: inset 0 0 0 1px rgba(40, 24, 10, .6), inset 0 0 calc(var(--burn) / 7) rgba(36, 20, 8, .6), inset 0 0 var(--burn) rgba(84, 52, 20, .62), 0 6px 22px rgba(0, 0, 0, .55);
  /* a panel inked on the page (admin.css .proto) */
  --c-panel: rgba(255, 248, 226, .22); --c-panel-shade: inset 0 0 0 3px rgba(255, 248, 226, .18), inset 0 0 24px rgba(120, 84, 40, .14); }
.chat-drawer { position: fixed; top: 10px; right: 10px; bottom: 10px; width: min(460px, calc(100vw - 20px)); display: flex; flex-direction: column; z-index: 50;
  background: var(--c-page) var(--parch, none) center / cover; color: var(--c-ink); font: 14px/1.45 var(--body, 'Segoe UI', system-ui, sans-serif);
  border: 0; border-radius: 3px; box-shadow: var(--c-scorch); box-sizing: border-box; padding: 10px 12px; }
@media (orientation: landscape) { .chat-drawer { width: calc(50vw - 10px); } }
.chat-drawer *, .chat-drawer *::before, .chat-drawer *::after { box-sizing: border-box; }
.chat-drawer[hidden], .chat-drawer [hidden], .chat-tab[hidden], .chat-ask[hidden] { display: none !important; }

/* the dashboard's buttons (admin.css button) */
.chat-drawer button, .chat-ask { font: inherit; color: var(--c-ink); background: var(--c-btn); border: 1px solid var(--c-btn-line); border-radius: 4px; padding: 4px 10px; cursor: pointer; white-space: nowrap; }
.chat-drawer button:hover:enabled, .chat-ask:hover { border-color: var(--c-bronze); color: var(--c-btn-hi); }
.chat-drawer button:disabled { opacity: .45; cursor: default; }
.chat-drawer select { font: inherit; color: var(--c-ink); background: var(--c-btn); border: 1px solid var(--c-btn-line); border-radius: 4px; padding: 3px 6px; }
.chat-drawer :is(button, select, textarea):focus-visible { outline: 1px solid var(--c-bronze); outline-offset: 1px; }
.chat-drawer .chat-send { padding: 4px 20px; color: var(--c-bronze-hi); border-color: var(--c-bronze); }

/* the edge tab, there while the drawer is hidden: a small loose sheet; clear of the map editor's own tray at mid height */
/* the Agent tab at the right edge */
.chat-side { position: fixed; right: 0; top: 24%; z-index: 49; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
.chat-side:has(.chat-tab[hidden]) { display: none; }
.chat-tab { display: inline-flex; align-items: center; gap: 8px; padding: 14px 8px 14px 9px; writing-mode: vertical-rl; cursor: pointer;
  font: 15px/1 var(--title, Georgia, serif); letter-spacing: .08em; color: var(--c-bronze-hi); border: 0; border-radius: 3px 0 0 3px;
  --burn: 16px; background: var(--c-page) var(--parch, none) center / cover; box-shadow: var(--c-scorch); }
.chat-tab:hover { color: var(--c-btn-hi); }
.chat-tab:focus { outline: 0; }
.chat-tab:focus-visible { outline: 1px solid var(--c-bronze); outline-offset: -4px; }
.chat-ask { position: fixed; z-index: 60; --burn: 14px; background: var(--c-page) var(--parch, none) center / cover; border: 0; box-shadow: var(--c-scorch); padding: 6px 14px; }
@media (pointer: coarse) { .chat-ask { padding: 10px 18px; font-size: 15px; } }

/* headed as the dashboard's dialogs are: the title face in bronze */
.chat-head { display: flex; align-items: center; gap: 10px; padding: 6px 6px 10px; border-bottom: 1px solid var(--c-line); }
.chat-head-name { display: flex; align-items: center; gap: 12px; min-width: 0; }
.chat-head-name strong { font: 400 22px/1 var(--title, Georgia, serif); letter-spacing: .02em; color: var(--c-bronze-hi); }
.chat-status { display: inline-flex; align-items: center; gap: 7px; font-size: 12px; color: var(--c-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.chat-head-buttons { display: flex; gap: 6px; }
.chat-head .chat-usage { margin-left: auto; }
.chat-head .chat-usage:empty + .chat-head-buttons { margin-left: auto; }

/* plan usage (usage.js): a chip a window, inked on parchment; green, ochre and blood as the dashboard's own marks */
.chat-usage { display: flex; gap: 5px; align-items: center; }
.chat-usage:empty { display: none; }
.usage-agent { font-size: 11px; letter-spacing: .08em; color: var(--c-dim); }
.chat-drawer .usage-chip { position: relative; font: 12px/1.3 ui-monospace, Consolas, monospace; font-variant-numeric: tabular-nums; padding: 2px 7px; border-radius: 2px;
  background: var(--c-page) var(--parch, none) center / cover; border: 1px solid; cursor: default; -webkit-touch-callout: none; user-select: none; }
/* scoped as .chat-drawer button is, or that rule's ink and border win; a wash of the light over the parchment */
.chat-drawer .usage-green { color: var(--better, #3f5a2a); border-color: var(--better, #3f5a2a); background: linear-gradient(rgba(63, 90, 42, .2), rgba(63, 90, 42, .2)), var(--c-page) var(--parch, none) center / cover; }
.chat-drawer .usage-yellow { color: var(--warn, #94560f); border-color: var(--warn, #94560f); background: linear-gradient(rgba(148, 86, 15, .22), rgba(148, 86, 15, .22)), var(--c-page) var(--parch, none) center / cover; }
.chat-drawer .usage-red { color: var(--c-page); background: var(--c-blood); border-color: var(--c-blood); }
.usage-tip { display: none; position: absolute; top: calc(100% + 6px); right: 0; z-index: 70; white-space: nowrap; font: 12px/1.3 var(--body, 'Segoe UI', sans-serif); color: var(--c-ink);
  background: var(--c-page) var(--parch, none) center / cover; box-shadow: var(--c-scorch); --burn: 12px; padding: 5px 9px; border-radius: 2px; }
.usage-chip:hover .usage-tip, .usage-chip.open .usage-tip { display: block; }
@media (pointer: coarse) { .chat-drawer .usage-chip { padding: 4px 9px; } }

/* the dot carries the colour, the word carries the meaning, so the status never rests on colour alone */
.chat-dot { width: 9px; height: 9px; border-radius: 50%; flex: none; background: var(--c-faint); border: 1px solid rgba(51, 35, 26, .5); }
.chat-dot-ready { background: var(--done, #a9a26a); }
.chat-dot-refused, .chat-dot-not-sent { background: var(--warn, #94560f); }
.chat-dot-error { background: var(--c-blood); }
.chat-dot-stopped { background: var(--c-faint); }
.chat-dot-thinking, .chat-dot-running { background: var(--owner, #8a6420); animation: chat-pulse 1.2s infinite ease-in-out; }
@keyframes chat-pulse { 0%, 100% { opacity: .3; } 50% { opacity: 1; } }

.chat-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 14px 6px; }
.chat-items { display: flex; flex-direction: column; gap: 14px; }
.chat-empty { margin: 24px 10px 0; color: var(--c-dim); text-align: center; }

/* what you said: a ruled panel on the right, as the dashboard's panels are; what came back: plain text, full width */
.chat-user { align-self: flex-end; max-width: 85%; background: var(--c-panel); border: 1px solid var(--c-line); box-shadow: var(--c-panel-shade); border-radius: 3px; padding: 7px 11px; white-space: pre-wrap; overflow-wrap: anywhere; }
.chat-assistant { position: relative; line-height: 1.55; }
.chat-assistant .chat-copy { position: absolute; top: 0; right: 0; font-size: 10.5px; padding: 2px 8px; }
.chat-md { padding-right: 56px; overflow-wrap: anywhere; }
.chat-md > :first-child { margin-top: 0; }
.chat-md > :last-child { margin-bottom: 0; }
.chat-md :is(h1, h2, h3, h4) { font: 400 16px var(--title, Georgia, serif); color: var(--c-bronze-hi); margin: 14px 0 6px; }
.chat-md p, .chat-md ul, .chat-md ol { margin: 8px 0; }
.chat-md li { margin: 3px 0; }
.chat-md ul, .chat-md ol { padding-left: 22px; }
.chat-md a { color: var(--bronze-hi, #4a2c14); }
.chat-md img { display: block; max-width: 100%; height: auto; margin: 6px 0; border: 1px solid var(--c-line); cursor: zoom-in; }
.chat-md blockquote { border-left: 2px solid var(--c-line); margin: 8px 0; padding: 2px 12px; color: var(--c-dim); }
.chat-md table { display: block; max-width: 100%; overflow-x: auto; margin: 10px 0; font-size: 13px; border-collapse: collapse; }
.chat-md th, .chat-md td { border: 1px solid var(--c-line); padding: 3px 8px; text-align: left; vertical-align: top; }
.chat-md pre { background: rgba(255, 248, 226, .4); border: 1px solid var(--c-line); padding: 8px 10px; overflow-x: auto; max-width: 100%; }
.chat-md code { font: 12.5px ui-monospace, Consolas, monospace; overflow-wrap: anywhere; }
.chat-md :not(pre) > code { background: rgba(255, 248, 226, .45); padding: 1px 5px; }
.chat-picks { display: flex; flex-wrap: wrap; gap: 6px; }
/* a questions table fills the drawer and its buttons wrap, so a long option is read whole, never cut off */
.chat-md table.chat-qtable { display: table; width: 100%; }
.chat-drawer .chat-pick { text-align: left; font-size: 13px; padding: 5px 10px; white-space: normal; overflow-wrap: anywhere; }
.chat-drawer .chat-pick[aria-pressed="true"] { color: var(--c-btn-hi); border-color: var(--c-bronze); background: var(--picked, rgba(125, 29, 20, .1)); }
.chat-drawer .chat-pick-send { margin-top: 4px; }

/* a tool call: what was asked for on its own header row, what came back underneath */
.chat-tool { border: 1px solid var(--c-line); background: var(--c-panel); box-shadow: var(--c-panel-shade); border-radius: 3px; overflow: hidden; }
.chat-tool > summary { list-style: none; cursor: pointer; display: flex; gap: 8px; align-items: center; padding: 5px 10px; color: var(--c-dim); font: 12px ui-monospace, Consolas, monospace; }
.chat-tool > summary::-webkit-details-marker { display: none; }
.chat-tool[open] > summary { border-bottom: 1px solid var(--c-line); }
.chat-tool-tag { font-size: 11px; font-weight: 700; border: 1px solid var(--c-line); padding: 0 7px; color: var(--c-ink); white-space: nowrap; }
.chat-tool-sum { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chat-tool-body { padding: 8px 10px 10px; }
.chat-tool-out { margin: 0; font: 12px/1.5 ui-monospace, Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere; max-height: 420px; overflow-y: auto; }
.chat-tool-out.chat-clamped { max-height: 9em; overflow: hidden; }
.chat-tool-more { margin-top: 6px; }
.chat-mark-ok { color: var(--better, #3f5a2a); }
.chat-mark-failed { color: var(--c-blood); }
.chat-mark-refused { color: var(--warn, #94560f); }
.chat-dots { display: inline-flex; gap: 4px; align-items: center; }
.chat-dots i { width: 5px; height: 5px; border-radius: 50%; background: var(--c-ink); animation: chat-dot 1.1s infinite ease-in-out; }
.chat-dots i:nth-child(2) { animation-delay: .18s; }
.chat-dots i:nth-child(3) { animation-delay: .36s; }
@keyframes chat-dot { 0%, 60%, 100% { opacity: .25; } 30% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .chat-dots i, .chat-dot-thinking, .chat-dot-running { animation: none; opacity: .7; } }

.chat-refusals { border: 1px solid var(--warn, #94560f); border-radius: 3px; padding: 10px 12px; background: var(--c-panel); }
.chat-refusals p { margin: 0 0 4px; font-weight: 600; }
.chat-refusals ul { margin: 0; padding-left: 20px; }
.chat-refusals li { font: 12.5px ui-monospace, Consolas, monospace; overflow-wrap: anywhere; }
.chat-error { border: 1px solid var(--c-blood); border-radius: 3px; padding: 10px 12px; color: var(--c-blood); white-space: pre-wrap; background: var(--c-panel); }
.chat-note { color: var(--c-dim); font-size: 13px; border-left: 2px solid var(--c-line); padding: 4px 10px; }
.chat-done { color: var(--c-dim); font-size: 12.5px; display: flex; flex-direction: column; align-items: flex-start; gap: 3px; border-top: 1px solid var(--c-line); padding-top: 8px; }
.chat-drawer .chat-reload { border: 0; background: none; padding: 0; color: var(--c-blood); text-decoration: underline; text-underline-offset: 3px; font: inherit; }

.chat-drawer .chat-jump { border: 0; border-top: 1px solid var(--c-line); border-radius: 0; padding: 7px; color: var(--c-blood); }

.chat-foot { border-top: 1px solid var(--c-line); padding: 10px 4px 4px; display: flex; flex-direction: column; gap: 8px; }
.chat-after { display: flex; gap: 10px; align-items: center; font-size: 13px; flex-wrap: wrap; }
.chat-after:empty { display: none; }
.chat-queue { border: 1px solid var(--c-line); border-radius: 3px; background: var(--c-panel); padding: 6px 10px; font-size: 13px; }
.chat-queue-head { display: flex; gap: 10px; align-items: center; justify-content: space-between; color: var(--c-dim); }
.chat-queue ul { list-style: none; margin: 6px 0 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.chat-queue li { display: flex; gap: 8px; align-items: center; }
.chat-queue-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chat-drawer .chat-queue-remove, .chat-drawer .chat-queue-next { font-size: 10.5px; padding: 3px 8px; }
.chat-attach { display: flex; flex-wrap: wrap; gap: 8px; padding-top: 6px; }
.chat-attach-item { position: relative; }
.chat-attach-item img, .chat-images img { display: block; height: 64px; max-width: 140px; object-fit: cover; border: 1px solid var(--c-line); cursor: zoom-in; }
.chat-attach-item.pending img { opacity: .45; }
.chat-drawer .chat-attach-remove { position: absolute; top: -7px; right: -7px; width: 20px; height: 20px; padding: 0; border-radius: 50%; font-size: 13px; line-height: 1; }
.chat-images { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; }
.chat-images img { height: auto; max-height: 160px; max-width: 100%; }
.chat-chip { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; border: 1px dashed var(--accent, #6b553c); color: var(--c-bronze-hi); border-radius: 4px; padding: 1px 4px 1px 10px; font-size: 12px; }
.chat-drawer .chat-chip button { border: 0; background: none; padding: 0 6px; font-size: 15px; line-height: 1; color: var(--c-dim); }
.chat-text { width: 100%; min-height: 96px; resize: none; font: inherit; line-height: 1.45; padding: 8px 11px; border: 1px solid var(--c-line); border-radius: 3px; background: var(--c-panel); box-shadow: var(--c-panel-shade); color: var(--c-ink); overflow-y: hidden; }
.chat-text::placeholder { color: var(--c-faint); }
.chat-drawer .chat-text:focus, .chat-drawer .chat-text:focus-visible { outline: 0; border-color: var(--c-bronze); }
.chat-buttons { display: flex; gap: 8px; align-items: center; }
.chat-spacer { flex: 1; }
`;

let api = null;

/** The drawer a page above this one already has, or null (a page opened on its own has none). */
export function inheritedAgent(win = window) {
  try {
    if (win.parent && win.parent !== win && win.parent.lwAgent) return win.parent.lwAgent;
  } catch {
    // A parent on another origin cannot be read: this page is on its own.
  }
  return null;
}

/**
 * Add the drawer to `win`'s page, once, and set `win.lwAgent`. In an iframe of a page that has the drawer it adds
 * nothing (no markup, no styles, no keyboard shortcut) and reuses the parent's.
 */
export function mount(win = window) {
  const inherited = inheritedAgent(win);
  if (inherited) {
    win.lwAgent = inherited;
    // This page's touches never reach the page above, so a tap here closes the drawer from here.
    if (typeof inherited.close === 'function') watchTapsAway(win.document, { isOpen: () => inherited.isOpen(), close: () => inherited.close() });
    return inherited;
  }
  if (api) return api;
  const doc = win.document;
  if (doc.getElementById('chat-drawer')) return win.lwAgent ?? null;
  const style = doc.createElement('style');
  style.id = 'chat-style';
  style.textContent = STYLE;
  doc.head.append(style);
  const holder = doc.createElement('div');
  holder.innerHTML = MARKUP;
  doc.body.append(...holder.children);
  api = startClient();
  startUsage(doc);
  win.lwAgent = api;
  return api;
}

mount();
