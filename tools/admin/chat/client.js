/* Copied from SunDog `dash/src/scripts/chat-client.ts` (ADR 0048). Types stripped. Swaps: header X-LoneWolf-Chat,
   storage keys lw.chat.*, "Lone Wolf dashboard". Left out: tasks and worktrees, the runs list, the skills list, the
   Merge/Review picks, the pfc:note hook, the tablet touch-outside close, the reader's phone mode.
   Added: the agent choice per message (Claude, or agy; a chip near the box), the model picker, and the page API
   (`put`, `onRunEnd`) that drawer.js hangs on `window.lwAgent`.

   The agent drawer, in the browser.

   Everything that can be decided without a document lives in the sibling modules: the frame parser, the
   transcript reducer, the one function that turns a reply into safe HTML, and the one that reads a keystroke. This
   file is the part that has to touch the page. It is written for a reader who loses track of thread state easily,
   which is why the drawer says where it stands at all times, keeps the transcript when the reader moves between
   pages, and never throws away what was typed.

   A reply keeps running when the reader moves to another page (rule 12). The page that leaves writes down which
   run it was reading and the last event it applied (`resume.js`), and the next page picks the run up through
   `POST /api/chat/attach` from the event after that one. A message sent while a reply is being written waits in a
   queue above the box (`queue.js`) and goes when the reply finishes on its own.

   An agy conversation cannot be resumed (the server refuses an id it did not start with 403, and agy's is not
   one), so after a run whose session event names agy the next message starts a new conversation.

   `startClient()` finds the drawer's elements by id (drawer.js mounts them) and returns the page API. */
import { askText, worthAsking } from './ask.js';
import { imageUrl, splitImages } from './image-line.js';
import { parseFrames } from './frames.js';
import { promptAction, promptSource, shouldSend, watchTapsAway } from './input.js';
import { MODELS, pageLine } from './limits.js';
import { renderMarkdown } from './markdown.js';
import { viewLine } from './where.js';
import { answerText, draftText, isMultiPick, isQuestionTable, parseOptions } from './options.js';
import { QUEUE_CAP, enqueue, putBack, removeQueued, restoreQueue, saveQueue, takeNext } from './queue.js';
import { readLiveRun, writeLiveRun } from './resume.js';
import {
  ITEM_CAP, addItem, addUser, applyEvent, dropUser, errorText, finishTurn, keyOf, newTranscript, resendOffer,
  statusOf, validItems,
} from './transcript.js';

/** How often the transcript is redrawn while text is streaming in. */
const DRAW_MS = 80;

/** Distance from the bottom at which new content still follows on its own. */
const STICK_PX = 80;

/** Lines of tool output shown before the rest is folded away. */
const OUTPUT_LINES = 6;

/** Characters that fill those six lines even when the output holds no newline at all. */
const WIDE_OUTPUT = 380;

/** What the fold button says, since one very long line is not "1 line" to a reader. */
const moreLabel = (lines) => (lines > 1 ? `Show all ${lines} lines` : 'Show the whole result');

const KEY_SESSION = 'lw.chat.session';
const KEY_OPEN = 'lw.chat.open';
const KEY_ITEMS = 'lw.chat.transcript';
const KEY_RESEND = 'lw.chat.resend';
const KEY_RUN = 'lw.chat.run';
const KEY_QUEUE = 'lw.chat.queue';
const KEY_MODEL = 'lw.chat.model';
/** The run whose events the stored transcript holds. */
const KEY_SHOWN = 'lw.chat.shown';

/**
 * A queued message sent the moment a reply ends can, in principle, reach the server before it has taken the
 * finished run off its list, and get 409. The stream closes only after that happens, so this is a backstop: a few
 * short waits, then the message goes back to the front of the queue rather than being lost.
 */
const BUSY_RETRIES = 4;
const BUSY_WAIT_MS = 500;

/** The wait before each try at picking a dropped stream up: three tries, then give up. */
const DROP_WAITS_MS = [1000, 3000, 9000];

/** An id for a queued message's row, so its Remove button removes that one. */
function rowId() {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

/**
 * Storage that is allowed to be missing.
 *
 * A private window, cleared site data, or a browser that refuses both stores is not an error worth showing: the
 * drawer works, it just forgets. Every read and write is wrapped, and a failed read reads as nothing stored.
 */
function get(store, key) {
  try {
    return (store === 'local' ? localStorage : sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

function put(store, key, value) {
  try {
    const where = store === 'local' ? localStorage : sessionStorage;
    if (value === null) where.removeItem(key);
    else where.setItem(key, value);
  } catch {
    // Nothing to do and nothing to say: the drawer works without it.
  }
}

const el = (id) => document.getElementById(id);

/** A pasted image as a thumbnail; a click opens it full size. */
function thumb(src) {
  const img = document.createElement('img');
  img.src = src;
  img.alt = 'Pasted image';
  img.addEventListener('click', () => window.open(src, '_blank', 'noopener'));
  return img;
}

export function startClient() {
  const drawer = el('chat-drawer');
  const scroller = el('chat-scroll');
  const list = el('chat-items');
  const empty = el('chat-empty');
  const statusDot = el('chat-dot');
  const statusWord = el('chat-status-text');
  const box = el('chat-text');
  const sendButton = el('chat-send');
  const stopButton = el('chat-stop');
  const newButton = el('chat-new');
  const hideButton = el('chat-hide');
  const openButton = el('chat-open');
  const tabDot = el('chat-tab-dot');
  const after = el('chat-after');
  const jump = el('chat-jump');
  const queueBox = el('chat-queue');
  const attachBox = el('chat-attach');
  const askButton = el('chat-ask');
  const chip = el('chat-agent-chip');
  const chipOff = el('chat-agent-off');
  const modelPick = el('chat-model');
  if (!(drawer && scroller && list && statusDot && statusWord && box && sendButton && stopButton && jump && after)) return null;

  let state = restore();
  let live = false;
  let runId = null;
  let aborter = null;
  /** Set by the Stop button, so the end of the stream reads as a choice, not a fault. */
  let stoppedByHand = false;
  /** True while the last thing that happened is a message the server would not take. */
  let notSent = false;
  /** The one automatic retry after a session this server no longer owns. */
  let retried = false;
  /** Whether the run that starts clears the box: true for a message typed there and sent. */
  let clearBox = false;
  /** The queued message in flight, so a refusal puts it back instead of losing it. */
  let fromQueue = null;
  /** The last event applied to the transcript, by its place in the run's log. */
  let lastSeq = -1;
  /** Times in a row this turn's stream dropped and was picked up again. */
  let drops = 0;
  /** A run this drawer lost touch with but cannot know is over. It stays stored, so the next page tries it again. */
  let lostRun = null;
  /** Ends a pickUp wait early, so a Stop pressed during it ends the turn at once. */
  let wakePickUp = null;
  /** The kind of the last event applied this turn: a `done` or an `error` means it ended on its own. */
  let endedWith = null;
  /** Whether that `done` said the run worked. */
  let lastOk = false;
  /** Messages waiting for the reply in progress to finish. */
  let queue = restoreQueue(get('session', KEY_QUEUE));
  /** True once the page is going away, so a turn's ending is written only once. */
  let left = false;
  let opener = null;
  /**
   * The node drawn for each item, by the item's stable key (`keyOf`), not its index. When the cap drops the oldest
   * items every index shifts, and nodes held by index would each be handed a different item.
   */
  let nodes = new Map();
  let drawTimer = null;
  let lastDraw = 0;
  /** One past the key of the last item drawn, so new content is noticed at the cap too. */
  let drawnEnd = 0;
  let lastStatus = '';
  /** Which turn is in flight. A reply stopped or cleared while its stream is unwinding must not end the next one. */
  let turn = 0;

  /** Which agent the next Send uses: 'claude' (the default) or 'agy'. Back to Claude after a send. */
  let agent = 'claude';
  /** `onEnd` from `put`, waiting for the next Send; memory only, so a reload loses it. */
  let pendingEnd = null;
  /** The `onEnd` of the run in flight, and those of queued messages by their row id. */
  let curEnd = null;
  const queuedEnd = new Map();
  const endListeners = [];

  // ---------------------------------------------------------------- the agent choice and the run-end hooks

  function setAgent(next) {
    agent = next === 'agy' ? 'agy' : 'claude';
    if (chip) chip.hidden = agent !== 'agy';
  }

  /** A run ended: the page's own listeners, then the one `put` left for it. Each is called once and never throws out. */
  function fireEnd(ok) {
    const own = curEnd;
    curEnd = null;
    for (const fn of endListeners) {
      try { fn({ ok }); } catch { /* a page's hook must not break the drawer */ }
    }
    if (own) {
      try { own({ ok }); } catch { /* same */ }
    }
  }

  // ---------------------------------------------------------------- transcript

  function restore() {
    const session = get('local', KEY_SESSION);
    const raw = get('session', KEY_ITEMS);
    if (!raw) return newTranscript([], session);
    try {
      // What comes back was written by this app, but it is text, and the renderer reads these fields straight
      // into the document.
      return newTranscript(validItems(JSON.parse(raw)), session);
    } catch {
      return newTranscript([], session);
    }
  }

  /**
   * The transcript and the run it is reading, written together.
   *
   * They have to agree: the next page asks for the event after `lastSeq` and applies it to this transcript, so a
   * transcript saved behind its number would lose events and one saved ahead would show them twice.
   */
  function save() {
    put('session', KEY_ITEMS, JSON.stringify(state.items.slice(-ITEM_CAP)));
    const record = live && runId ? { id: runId, seq: lastSeq } : lostRun;
    put('session', KEY_RUN, record ? writeLiveRun(record) : null);
  }

  function nearBottom() {
    return scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < STICK_PX;
  }

  function mark(item) {
    const span = document.createElement('span');
    if (item.status === 'running') {
      span.className = 'chat-dots';
      span.title = 'Running';
      span.append(document.createElement('i'), document.createElement('i'), document.createElement('i'));
      return span;
    }
    const marks = { ok: ['✓', 'Worked'], failed: ['✗', 'Failed'], refused: ['○', 'Refused'] };
    const [glyph, word] = marks[item.status];
    span.className = `chat-mark-${item.status}`;
    span.textContent = glyph;
    span.title = word;
    return span;
  }

  function create(item) {
    const node = document.createElement('div');
    node.dataset.kind = item.kind;
    switch (item.kind) {
      case 'user':
        node.className = 'chat-user';
        break;
      case 'assistant': {
        node.className = 'chat-assistant';
        const copy = document.createElement('button');
        copy.type = 'button';
        copy.className = 'chat-copy';
        copy.textContent = 'Copy';
        const body = document.createElement('div');
        body.className = 'chat-md';
        node.append(copy, body);
        break;
      }
      case 'tool': {
        const details = document.createElement('details');
        details.className = 'chat-tool';
        details.dataset.kind = 'tool';
        const summary = document.createElement('summary');
        const tag = document.createElement('span');
        tag.className = 'chat-tool-tag';
        const sum = document.createElement('span');
        sum.className = 'chat-tool-sum';
        summary.append(mark(item), tag, sum);
        const body = document.createElement('div');
        body.className = 'chat-tool-body';
        const out = document.createElement('pre');
        out.className = 'chat-tool-out';
        const more = document.createElement('button');
        more.type = 'button';
        more.className = 'chat-tool-more';
        more.hidden = true;
        body.append(out, more);
        details.append(summary, body);
        return details;
      }
      case 'refusals': {
        node.className = 'chat-refusals';
        node.append(document.createElement('p'), document.createElement('ul'));
        break;
      }
      case 'error':
        node.className = 'chat-error';
        break;
      case 'note':
        node.className = 'chat-note';
        break;
      case 'done': {
        node.className = 'chat-done';
        const words = document.createElement('span');
        // A button, not a link to location.href: on a page whose URL carries a hash, following that link only
        // scrolls and never reloads.
        const link = document.createElement('button');
        link.type = 'button';
        link.className = 'chat-reload';
        link.textContent = 'Reload page to see changes';
        link.hidden = true;
        link.addEventListener('click', () => location.reload());
        node.append(words, link);
        break;
      }
      default:
        break;
    }
    return node;
  }

  /**
   * The Options cells of a reply's questions table, turned into buttons (rule 8).
   *
   * The buttons are made here, after sanitizing, from the cell's text, so a reply still cannot put a control of its
   * own on the page. With one question a tap sends the answer; with several, a tap picks one option per row and
   * `Send answers` sends them all as one message.
   */
  function addChoices(body) {
    for (const table of body.querySelectorAll('table')) {
      const headers = [...table.querySelectorAll('thead th')].map((th) => th.textContent ?? '');
      if (!isQuestionTable(headers)) continue;
      const rows = [];
      for (const tr of table.querySelectorAll('tbody tr')) {
        const cells = tr.querySelectorAll('td');
        if (cells.length !== 3) continue;
        const choices = parseOptions(cells[2].textContent ?? '');
        const multi = isMultiPick(cells[1].textContent ?? '');
        if (choices.length) rows.push({ n: (cells[0].textContent ?? '').trim(), choices, cell: cells[2], multi });
      }
      if (!rows.length) continue;
      table.classList.add('chat-qtable');
      // One question that takes one pick sends on the tap; anything else waits for Send answers.
      const single = rows.length === 1 && !rows[0].multi;
      // Each row's picks, kept in the order of its options.
      const picked = new Map();
      const all = [];
      const sendAll = document.createElement('button');
      sendAll.type = 'button';
      sendAll.className = 'chat-pick-send';
      sendAll.textContent = 'Send answers';
      sendAll.disabled = true;
      // An `other` pick needs the person's words, so it goes to the box and waits.
      const finish = (picks) => {
        for (const b of all) b.disabled = true;
        sendAll.disabled = true;
        const draft = draftText(picks);
        if (draft === null) void send(answerText(picks));
        else fill(draft);
      };
      for (const row of rows) {
        row.cell.textContent = '';
        const wrap = document.createElement('div');
        wrap.className = 'chat-picks';
        const buttons = [];
        for (const choice of row.choices) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'chat-pick';
          b.textContent = `${choice.letter}) ${choice.label}`;
          b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', () => {
            const pick = { n: row.n, letter: choice.letter, label: choice.label };
            if (single) {
              b.setAttribute('aria-pressed', 'true');
              finish([pick]);
              return;
            }
            const on = b.getAttribute('aria-pressed') !== 'true';
            if (!row.multi) for (const other of buttons) other.setAttribute('aria-pressed', 'false');
            b.setAttribute('aria-pressed', String(on));
            const chosen = row.choices
              .filter((_, i) => buttons[i].getAttribute('aria-pressed') === 'true')
              .map((c) => ({ n: row.n, letter: c.letter, label: c.label }));
            if (chosen.length) picked.set(row.n, chosen);
            else picked.delete(row.n);
            sendAll.disabled = picked.size === 0;
          });
          all.push(b);
          buttons.push(b);
          wrap.append(b);
        }
        row.cell.append(wrap);
      }
      if (!single) {
        sendAll.addEventListener('click', () => {
          const picks = rows.flatMap((r) => picked.get(r.n) ?? []);
          if (picks.length) finish(picks);
        });
        table.after(sendAll);
      }
    }
  }

  /**
   * One item's node brought up to date.
   *
   * The node is changed in place rather than replaced, so a tool result the person has opened stays open while the
   * rest of the turn streams in, and the assistant block being read does not jump under the reader.
   */
  function update(node, item, key) {
    switch (item.kind) {
      case 'user': {
        // Pasted images show as pictures, not as the path the message carries.
        if (node.dataset.src === item.text) break;
        node.dataset.src = item.text;
        const { text, paths } = splitImages(item.text);
        node.textContent = text;
        if (paths.length) {
          const strip = document.createElement('div');
          strip.className = 'chat-images';
          for (const path of paths) strip.append(thumb(imageUrl(path)));
          node.prepend(strip);
        }
        break;
      }
      case 'error':
      case 'note':
        // Never innerHTML: a tool's output and an error's text are not markup.
        node.textContent = item.text;
        break;
      case 'assistant': {
        const body = node.querySelector('.chat-md');
        if (body && node.dataset.src !== item.text) {
          node.dataset.src = item.text;
          body.innerHTML = renderMarkdown(item.text);
          addChoices(body);
        }
        node.dataset.key = String(key);
        break;
      }
      case 'tool': {
        const summary = node.querySelector('summary');
        const tag = node.querySelector('.chat-tool-tag');
        const sum = node.querySelector('.chat-tool-sum');
        const out = node.querySelector('.chat-tool-out');
        const more = node.querySelector('.chat-tool-more');
        if (!summary || !tag || !sum || !out || !more) return;
        if (node.dataset.status !== item.status) {
          node.dataset.status = item.status;
          const first = summary.firstChild;
          if (first) summary.replaceChild(mark(item), first);
          else summary.prepend(mark(item));
        }
        tag.textContent = item.name;
        tag.hidden = !item.name;
        sum.textContent = item.summary;
        const text = item.result || (item.status === 'running' ? 'Waiting for the result.' : 'No output.');
        if (out.textContent !== text) {
          out.textContent = text;
          // Long by lines or by sheer length: one unbroken paragraph of output wraps to a dozen rows and buries
          // the reply under it just as surely.
          const lines = text.split('\n').length;
          const long = lines > OUTPUT_LINES || text.length > WIDE_OUTPUT;
          // A long result is folded rather than cut: the whole of it is one press away.
          const expanded = node.dataset.expanded === '1';
          out.classList.toggle('chat-clamped', long && !expanded);
          more.hidden = !long;
          more.textContent = expanded ? 'Show less' : moreLabel(lines);
        }
        break;
      }
      case 'refusals': {
        const line = node.querySelector('p');
        const ul = node.querySelector('ul');
        if (!line || !ul) return;
        const count = item.denied.length;
        line.textContent = count === 1
          ? 'Auto mode blocked 1 action. Run it in a terminal session if you still want it.'
          : `Auto mode blocked ${count} actions. Run them in a terminal session if you still want them.`;
        ul.textContent = '';
        for (const one of item.denied) {
          const li = document.createElement('li');
          li.textContent = `${one.tool} ${one.summary}`.trim();
          ul.append(li);
        }
        break;
      }
      case 'done': {
        const words = node.querySelector('span');
        const link = node.querySelector('.chat-reload');
        if (!words || !link) return;
        const seconds = (item.ms / 1000).toFixed(1);
        words.textContent = item.ok
          ? `Finished in ${seconds} seconds, ${item.turns} turn${item.turns === 1 ? '' : 's'}.`
          : `Ended without finishing, after ${seconds} seconds.`;
        // Offered only when the turn ran something that can write, so it stops being a line that appears after
        // every reply and means nothing.
        link.hidden = !item.changed;
        break;
      }
      default:
        break;
    }
  }

  function setStatus() {
    const status = statusOf(state, { live, notSent });
    // An aria-live region announces every assignment, so it is assigned only when the words actually changed.
    if (status.text !== lastStatus) {
      lastStatus = status.text;
      statusWord.textContent = status.text;
    }
    statusDot.className = `chat-dot chat-dot-${status.tone}`;
    syncTab();
  }

  /** The edge tab: shown only while the drawer is hidden, with the same dot as the header. */
  function syncTab() {
    if (!openButton) return;
    openButton.hidden = isOpen();
    if (tabDot) tabDot.className = statusDot.className;
  }

  /**
   * The transcript, brought up to date.
   *
   * It follows the bottom only while the person is already there. Once they have scrolled up to read something, new
   * content below is announced and nothing moves under them. `toBottom` is for the moments that are not new
   * content: opening the drawer, and starting over.
   */
  function draw(toBottom = false) {
    const stick = toBottom || nearBottom();
    const first = state.base;
    const end = keyOf(state, state.items.length);
    const grew = end !== drawnEnd;
    // Items the cap dropped from the front, and any taken back from the end.
    for (const [key, node] of nodes) {
      if (key >= first && key < end) continue;
      node.remove();
      nodes.delete(key);
    }
    state.items.forEach((item, i) => {
      const key = keyOf(state, i);
      const held = nodes.get(key);
      if (held && held.dataset.kind === item.kind) {
        update(held, item, key);
        return;
      }
      const node = create(item);
      update(node, item, key);
      // A key not held yet is always past every key that is, so it goes at the end.
      if (held) held.replaceWith(node);
      else list.append(node);
      nodes.set(key, node);
    });
    drawnEnd = end;
    if (empty) empty.hidden = state.items.length > 0;
    setStatus();
    // Saving is a full serialize and a synchronous write, so it rides with the draw rather than running once per
    // streamed character.
    save();
    if (stick) {
      scroller.scrollTop = scroller.scrollHeight;
      jump.hidden = true;
    } else if (live || grew) {
      jump.hidden = false;
    }
  }

  /** Redrawn at most every eighty milliseconds, because a delta can arrive per character. */
  function schedule() {
    const since = Date.now() - lastDraw;
    if (since >= DRAW_MS) {
      lastDraw = Date.now();
      draw();
      return;
    }
    if (drawTimer) return;
    drawTimer = setTimeout(() => {
      drawTimer = null;
      lastDraw = Date.now();
      draw();
    }, DRAW_MS - since);
  }

  function show(item) {
    state = addItem(state, item);
    draw();
  }

  // ---------------------------------------------------------------- the drawer

  function isOpen() {
    return !drawer.hidden;
  }

  function open(from, focus = true) {
    if (from) opener = from;
    drawer.hidden = false;
    put('local', KEY_OPEN, '1');
    openButton?.setAttribute('aria-expanded', 'true');
    draw(true);
    syncTab();
    if (focus) box.focus();
  }

  /** Hide, never end: the conversation and a running reply carry on. A tap away leaves focus where it lands. */
  function close(refocus = true) {
    drawer.hidden = true;
    put('local', KEY_OPEN, '0');
    openButton?.setAttribute('aria-expanded', 'false');
    syncTab();
    if (!refocus) return;
    const back = opener && opener.isConnected ? opener : openButton;
    back?.focus();
  }

  // On the iPad a tap anywhere off the drawer closes it (input.js `isTapAway`).
  watchTapsAway(document, { isOpen, close: () => close(false) });

  function toggle(from) {
    if (isOpen()) close();
    else open(from);
  }

  /** Text into the box without losing what is already there, caret at the end. `focus: false` leaves it unfocused. */
  function fill(text, focus = true) {
    const held = box.value.trim();
    box.value = held ? `${box.value.replace(/\s+$/, '')}\n${text}` : text;
    grow();
    if (focus) box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  }

  function grow() {
    const style = getComputedStyle(box);
    const line = parseFloat(style.lineHeight) || 21;
    const pad = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + 2 || 24;
    const max = line * 8 + pad;
    box.style.height = 'auto';
    const wanted = box.scrollHeight;
    box.style.height = `${Math.min(wanted, max)}px`;
    box.style.overflowY = wanted > max ? 'auto' : 'hidden';
  }

  function setLive(on) {
    live = on;
    // Send stays live while a reply is being written: what it sends then waits in the queue for that reply.
    sendButton.title = on ? 'Adds the message to the queue. It is sent when this reply finishes.' : '';
    stopButton.disabled = !on;
    setStatus();
    drawQueue();
  }

  // ---------------------------------------------------------------- the queue

  function setQueue(next) {
    queue = next;
    put('session', KEY_QUEUE, queue.length ? saveQueue(queue) : null);
    drawQueue();
  }

  /**
   * The queue, just above the box: what is waiting, each with its own Remove button, and a Send next button
   * whenever nothing is running to send it on its own.
   */
  function drawQueue() {
    if (!queueBox) return;
    queueBox.textContent = '';
    queueBox.hidden = queue.length === 0;
    if (!queue.length) return;
    const head = document.createElement('div');
    head.className = 'chat-queue-head';
    const label = document.createElement('span');
    const full = queue.length >= QUEUE_CAP ? ' The queue is full.' : '';
    label.textContent = live
      ? `Queued: ${queue.length}. The first is sent when this reply finishes.${full}`
      : `Queued: ${queue.length}. Not sent yet.${full}`;
    head.append(label);
    if (!live) {
      const next = document.createElement('button');
      next.type = 'button';
      next.className = 'chat-queue-next';
      next.textContent = 'Send next';
      next.addEventListener('click', () => void sendQueued());
      head.append(next);
    }
    const rows = document.createElement('ul');
    for (const item of queue) {
      const row = document.createElement('li');
      const text = document.createElement('span');
      text.className = 'chat-queue-text';
      // Never innerHTML: a queued message is what was typed, not markup.
      text.textContent = (item.agent === 'agy' ? 'agy: ' : '') + item.text;
      text.title = item.text;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'chat-queue-remove';
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label', `Remove queued message: ${item.text.slice(0, 60)}`);
      remove.addEventListener('click', () => {
        queuedEnd.delete(item.id);
        setQueue(removeQueued(queue, item.id));
      });
      row.append(text, remove);
      rows.append(row);
    }
    queueBox.append(head, rows);
  }

  /** The first queued message, sent into this conversation as if Send had been pressed. */
  async function sendQueued() {
    if (live) return;
    const { next, rest } = takeNext(queue);
    if (!next) return;
    setQueue(rest);
    retried = false;
    const onEnd = queuedEnd.get(next.id) ?? null;
    queuedEnd.delete(next.id);
    await run(next.text, { fromBox: false, queued: next, busyTries: 0, agent: next.agent === 'agy' ? 'agy' : 'claude', onEnd });
  }

  /** The line above the composer: the way back from a reply that was cut off. */
  function offerResend(message) {
    after.textContent = '';
    if (!message) return;
    const text = document.createElement('span');
    text.textContent = 'That reply was cut off.';
    const again = document.createElement('button');
    again.type = 'button';
    again.textContent = 'Send it again';
    again.addEventListener('click', () => {
      put('session', KEY_RESEND, null);
      after.textContent = '';
      void send(message);
    });
    after.append(text, again);
  }

  // ---------------------------------------------------------------- sending

  function sessionId() {
    return get('local', KEY_SESSION);
  }

  /** The model the picker holds, or null for the default (the server's own choice). */
  function chosenModel() {
    const value = modelPick ? modelPick.value : '';
    return MODELS.includes(value) ? value : null;
  }

  /**
   * Send pressed, by the button or by Enter.
   *
   * While a reply is being written the message joins the queue and the box empties, the way Claude Code takes what
   * is typed while it works. With nothing running, an empty box sends the first queued message, which is the way
   * to carry on after Stop.
   */
  async function send(text) {
    const message = text.trim();
    if (live) {
      if (!message) return;
      const id = rowId();
      const next = enqueue(queue, message, id, agent);
      // Full, or too long to hold: it stays in the box rather than vanishing.
      if (next === queue) return;
      if (pendingEnd) {
        queuedEnd.set(id, pendingEnd);
        pendingEnd = null;
      }
      setQueue(next);
      setAgent('claude');
      box.value = '';
      clearImages();
      grow();
      return;
    }
    if (!message) {
      await sendQueued();
      return;
    }
    retried = false;
    const onEnd = pendingEnd;
    pendingEnd = null;
    await run(message, { fromBox: true, queued: null, busyTries: 0, agent, onEnd });
  }

  async function run(message, opts) {
    stoppedByHand = false;
    notSent = false;
    runId = null;
    lastSeq = -1;
    drops = 0;
    lostRun = null;
    endedWith = null;
    lastOk = false;
    clearBox = opts.fromBox;
    fromQueue = opts.queued;
    curEnd = opts.onEnd ?? null;
    turn += 1;
    // On screen and stored before the request goes out, so a page left at any point from here on offers this
    // message again. A refusal takes it back (`unsend`).
    state = addUser(state, message);
    put('session', KEY_RESEND, message);
    after.textContent = '';
    setLive(true);
    draw(true);
    // An agy conversation cannot be resumed, and a run asked for on agy starts its own: only Claude gets the id.
    const sent = opts.agent === 'claude' ? sessionId() : null;
    const model = chosenModel();
    const view = viewLine(window);
    aborter = new AbortController();
    let response;
    try {
      response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-LoneWolf-Chat': '1' },
        // The page goes along so the agent knows what "this page" means (rule 10).
        body: JSON.stringify({
          message,
          agent: opts.agent,
          page: pageLine(document.title, location.pathname),
          // and what is in view on it: the book, step, sheet and selection the pages report (where.js)
          ...(view ? { view } : {}),
          ...(sent ? { sessionId: sent } : {}),
          ...(model ? { model } : {}),
        }),
        signal: aborter.signal,
      });
    } catch {
      // Leaving the page aborted this request before the run answered. The message was stored above to offer again
      // on the next page, and no ending is written.
      if (left) return;
      unsend(message);
      requeue();
      handBack(opts);
      setLive(false);
      // An abort before the reply arrived is the person's own doing, not a failure.
      if (!stoppedByHand) {
        notSent = true;
        show({ kind: 'error', text: 'Could not reach the local server.' });
      }
      return;
    }
    if (!response.ok) {
      await refused(response, message, sent !== null, opts);
      return;
    }
    await read(response);
  }

  /** A message that never became a run keeps its `put` hook for the next Send. */
  function handBack(opts) {
    curEnd = null;
    if (opts.onEnd && !pendingEnd && opts.fromBox) pendingEnd = opts.onEnd;
    else if (opts.onEnd && opts.queued) queuedEnd.set(opts.queued.id, opts.onEnd);
  }

  /** A queued message that did not become a turn goes back to the front of the queue. */
  function requeue() {
    if (!fromQueue) return;
    setQueue(putBack(queue, fromQueue));
    fromQueue = null;
  }

  /**
   * Pick up a run that a page before this one started, from the event after the last one that page applied. From
   * here it reads exactly as a run this page started: the same stream, the same Stop, the same ending.
   */
  async function attach(record, again = false) {
    if (!again) drops = 0;
    lostRun = null;
    stoppedByHand = false;
    notSent = false;
    clearBox = false;
    fromQueue = null;
    endedWith = null;
    lastOk = false;
    runId = record.id;
    put('session', KEY_SHOWN, record.id);
    lastSeq = record.seq;
    turn += 1;
    after.textContent = '';
    setLive(true);
    draw();
    aborter = new AbortController();
    let response;
    try {
      response = await fetch('/api/chat/attach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-LoneWolf-Chat': '1' },
        body: JSON.stringify({ id: record.id, from: record.from }),
        signal: aborter.signal,
      });
    } catch {
      if (left) return;
      if (stoppedByHand) {
        endStopped();
        return;
      }
      // The server did not answer: the run may well still be going there.
      await pickUp(turn, record);
      return;
    }
    if (!response.ok) {
      let body = '';
      try {
        body = (await response.text()).trim();
      } catch {
        body = '';
      }
      // Only a 404 says the run is over. Anything else while picking a dropped stream up (the server restarting,
      // say) is one more failed try.
      if (again && response.status !== 404 && !stoppedByHand) {
        await pickUp(turn, record);
        return;
      }
      if (stoppedByHand) {
        endStopped();
        return;
      }
      runId = null;
      aborter = null;
      setLive(false);
      // Gone means it finished, or was stopped, longer ago than the server keeps it.
      if (response.status === 404) show({ kind: 'note', text: 'This reply ended while you were away.', stopped: false });
      else show({ kind: 'error', text: errorText(body || `The server answered ${response.status}.`) });
      return;
    }
    await read(response);
  }

  /** A turn the person stopped while no stream was open (an attach refused or failed, or a wait between tries). */
  function endStopped() {
    drops = 0;
    runId = null;
    aborter = null;
    fromQueue = null;
    put('session', KEY_RESEND, null);
    setLive(false);
    state = finishTurn(state, 'stopped');
    draw();
    fireEnd(false);
  }

  /**
   * The stream of a run that may still be going dropped, or the try at picking it up failed. Wait, longer each
   * time, and attach again from the event after the last one applied. After the last try the turn ends on screen,
   * but the run is not called over: its record stays stored.
   */
  async function pickUp(mine, record) {
    if (drops < DROP_WAITS_MS.length) {
      const wait = DROP_WAITS_MS[drops];
      drops += 1;
      await new Promise((r) => {
        const timer = setTimeout(r, wait);
        wakePickUp = () => {
          clearTimeout(timer);
          r();
        };
      });
      wakePickUp = null;
      if (mine !== turn || left) return;
      // Stop pressed during the wait: no stream is open to abort, so the turn ends here.
      if (stoppedByHand) {
        endStopped();
        return;
      }
      await attach({ ...record, from: record.seq + 1 }, true);
      return;
    }
    drops = 0;
    lostRun = record;
    runId = null;
    aborter = null;
    fromQueue = null;
    put('session', KEY_RESEND, null);
    setLive(false);
    show({
      kind: 'note',
      text: 'Lost touch with this reply after three tries. It may still be going on the server; reload the page to try again.',
      stopped: false,
    });
  }

  /**
   * A refusal from the server, said in words that name the next move.
   *
   * What the person typed is still in the box in every one of these, because the box is only cleared when a run has
   * actually started.
   */
  async function refused(response, message, hadSession, opts) {
    let body = '';
    try {
      body = (await response.text()).trim();
    } catch {
      body = '';
    }
    unsend(message);
    setLive(false);
    // A queued message sent as the last reply ended, a moment before the server had let go of that reply: wait
    // briefly and try again, rather than drop it.
    if (response.status === 409 && opts.queued && opts.busyTries < BUSY_RETRIES) {
      await new Promise((r) => setTimeout(r, BUSY_WAIT_MS));
      if (!live && !left) {
        await run(message, { ...opts, busyTries: opts.busyTries + 1 });
        return;
      }
    }
    if (response.status === 403 && hadSession && /conversation/i.test(body)) {
      put('local', KEY_SESSION, null);
      state = { ...state, sessionId: null };
      show({ kind: 'note', text: 'That conversation is no longer available here. Starting a new one.', stopped: false });
      if (!retried) {
        retried = true;
        await run(message, opts);
        return;
      }
    }
    requeue();
    handBack(opts);
    const said = {
      409: 'A reply is still in progress for this conversation.',
      413: 'That message is too long.',
      429: 'Too many replies are running or waiting. Stop one or wait.',
    };
    notSent = true;
    // Anything else is the server's own words, which may be newer than this file.
    show({ kind: 'error', text: said[response.status] ?? errorText(body || `The server answered ${response.status}.`) });
  }

  /** The message never became a turn: out of the transcript, and nothing to resend. */
  function unsend(message) {
    state = dropUser(state, message);
    put('session', KEY_RESEND, null);
    draw();
  }

  async function read(response) {
    const mine = turn;
    const body = response.body;
    if (!body) {
      setLive(false);
      show({ kind: 'error', text: 'The reply ended unexpectedly.' });
      fireEnd(false);
      return;
    }
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parsed = parseFrames(buffer);
        buffer = parsed.rest;
        for (const frame of parsed.frames) take(frame.event, frame.data, frame.id);
        schedule();
      }
    } catch {
      // A stop aborts the reader, and so does the server going away mid-run. Which one it was is settled below, by
      // whether the person pressed the button.
    }
    if (drawTimer) {
      clearTimeout(drawTimer);
      drawTimer = null;
    }
    // Started over, or another turn began: this one's ending belongs to a conversation that is no longer on
    // screen. Leaving the page is different: the run carries on without this page, and the next page picks it up
    // from what `leaving` saved, so nothing here may end the turn or forget the run.
    if (mine !== turn || left) return;
    // The stream dropped with the run still going (a network blip, the server restarting): the run lives on in the
    // server, so pick it up from the last event applied rather than call the reply over. The attach route answers
    // 404 once the run is gone, which ends the turn there.
    if (!stoppedByHand && endedWith !== 'done' && endedWith !== 'error' && runId) {
      await pickUp(mine, { id: runId, seq: lastSeq });
      return;
    }
    drops = 0;
    // Ended on its own: the stream closed after the run's last event, a reply or an error. The server takes a run
    // off its list before it closes the stream, so a queued message sent now is not refused as a second reply.
    const onItsOwn = !stoppedByHand && (endedWith === 'done' || endedWith === 'error');
    state = finishTurn(state, stoppedByHand ? 'stopped' : 'ended');
    // The turn is over either way, so an offer to send it again belongs to this ending and not to the one before.
    put('session', KEY_RESEND, null);
    after.textContent = '';
    runId = null;
    aborter = null;
    fromQueue = null;
    setLive(false);
    draw();
    fireEnd(onItsOwn && endedWith === 'done' && lastOk);
    // A Stop leaves the queue where it is, for Send next or an empty Send.
    if (onItsOwn && queue.length) void sendQueued();
  }

  function take(event, data, id) {
    let parsed;
    try {
      parsed = JSON.parse(data);
    } catch {
      return;
    }
    if (event === 'run') {
      const got = parsed && parsed.id;
      runId = typeof got === 'string' ? got : null;
      put('session', KEY_SHOWN, runId);
      // The run exists, so the message has become a turn, and a queued one has left the queue for good. A message
      // typed in the box leaves the box now too; a queued one never touches what is being typed there. The agent
      // choice was for this message, so it goes back to Claude.
      fromQueue = null;
      put('session', KEY_RESEND, null);
      after.textContent = '';
      if (clearBox) {
        box.value = '';
        clearImages();
        grow();
        setAgent('claude');
      }
      draw();
      return;
    }
    if (typeof parsed !== 'object' || parsed === null) return;
    if (typeof parsed.kind !== 'string') return;
    // Each event's place in the run's log. One at or before the last applied is one this transcript already has,
    // which a page that picks a run up must not add twice.
    if (id !== undefined && /^\d+$/.test(id)) {
      const seq = Number(id);
      if (seq <= lastSeq) return;
      lastSeq = seq;
      drops = 0;
    }
    endedWith = parsed.kind;
    if (parsed.kind === 'done') lastOk = parsed.ok === true;
    state = applyEvent(state, parsed);
    // An agy conversation cannot be resumed: its id is never kept, so the next message starts a new conversation.
    if (parsed.kind === 'session') put('local', KEY_SESSION, parsed.model === 'agy' ? null : parsed.id);
  }

  async function stop() {
    if (!live) return;
    stoppedByHand = true;
    // Held now: a message sent while the stop request is in the air must not have its own connection aborted by
    // this one.
    const stopping = runId;
    const mine = aborter;
    if (stopping) {
      try {
        await fetch('/api/chat/stop', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-LoneWolf-Chat': '1' },
          body: JSON.stringify({ id: stopping }),
        });
      } catch {
        // The run is stopped by the abort below in any case.
      }
    }
    mine?.abort();
    wakePickUp?.();
  }

  // ---------------------------------------------------------------- wiring

  sendButton.addEventListener('click', () => void send(composed()));
  stopButton.addEventListener('click', () => void stop());
  hideButton?.addEventListener('click', () => close());
  openButton?.addEventListener('click', () => toggle(openButton));
  chipOff?.addEventListener('click', () => { setAgent('claude'); box.focus(); });
  if (modelPick) {
    const saved = get('local', KEY_MODEL);
    if (saved && MODELS.includes(saved)) modelPick.value = saved;
    modelPick.addEventListener('change', () => put('local', KEY_MODEL, modelPick.value || null));
  }
  jump.addEventListener('click', () => {
    scroller.scrollTop = scroller.scrollHeight;
    jump.hidden = true;
  });
  scroller.addEventListener('scroll', () => {
    if (nearBottom()) jump.hidden = true;
  });

  box.addEventListener('input', grow);
  // A pasted image is saved on the server and shown as a thumbnail above the box; its path goes in the message when
  // it is sent (tools/chat/image.py).
  box.addEventListener('paste', (event) => {
    const files = [...(event.clipboardData?.items ?? [])]
      .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
      .map((item) => item.getAsFile())
      .filter((file) => file !== null);
    if (!files.length) return;
    event.preventDefault();
    for (const file of files) void pasteImage(file);
  });

  let images = [];

  function drawImages() {
    if (!attachBox) return;
    attachBox.textContent = '';
    attachBox.hidden = images.length === 0;
    for (const image of images) {
      const cell = document.createElement('div');
      cell.className = image.line ? 'chat-attach-item' : 'chat-attach-item pending';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'chat-attach-remove';
      remove.textContent = '×';
      remove.title = 'Remove this image';
      remove.setAttribute('aria-label', 'Remove this image');
      remove.addEventListener('click', () => dropImage(image));
      cell.append(thumb(image.url), remove);
      attachBox.append(cell);
    }
  }

  const revoke = (url) => { try { URL.revokeObjectURL(url); } catch { /* no object urls here */ } };

  function dropImage(image) {
    images = images.filter((i) => i !== image);
    revoke(image.url);
    drawImages();
  }

  function clearImages() {
    for (const image of images) revoke(image.url);
    images = [];
    drawImages();
  }

  /** What Send sends: the box's text, then a line for each pasted image. Empty while one is still saving. */
  function composed() {
    if (images.some((i) => !i.line)) {
      show({ kind: 'note', text: 'Wait for the pasted image to finish saving.', stopped: false });
      return '';
    }
    return [box.value.trimEnd(), ...images.map((i) => i.line)].filter(Boolean).join('\n');
  }

  async function pasteImage(file) {
    const image = { url: URL.createObjectURL(file), line: null };
    images = [...images, image];
    drawImages();
    try {
      const response = await fetch('/api/chat/image', {
        method: 'POST',
        headers: { 'Content-Type': file.type, 'X-LoneWolf-Chat': '1' },
        body: file,
      });
      if (response.ok) image.line = (await response.json()).line;
      else show({ kind: 'error', text: (await response.text()).trim() || 'The image could not be pasted.' });
    } catch {
      show({ kind: 'error', text: 'Could not reach the local server.' });
    }
    if (!images.includes(image)) return;
    if (image.line) drawImages();
    else dropImage(image);
  }

  box.addEventListener('keydown', (event) => {
    if (!shouldSend(event)) return;
    event.preventDefault();
    void send(composed());
  });

  newButton?.addEventListener('click', () => clear());

  function clear() {
    const was = live;
    void stop();
    startOver(null);
    setLive(false);
    setQueue([]);
    queuedEnd.clear();
    draw(true);
    box.focus();
    if (was) fireEnd(false);
  }

  /** An empty transcript for the conversation `session` (null: a new one). */
  function startOver(session) {
    turn += 1;
    state = newTranscript([], session);
    nodes = new Map();
    drawnEnd = 0;
    notSent = false;
    list.textContent = '';
    put('local', KEY_SESSION, session);
    put('session', KEY_ITEMS, null);
    put('session', KEY_RESEND, null);
    put('session', KEY_RUN, null);
    put('session', KEY_SHOWN, null);
    lostRun = null;
    after.textContent = '';
  }

  // The page's own hook: a button anywhere can hand the drawer a prompt (rule 7). One listener. It places the prompt
  // in the box for the person to send, except a bare slash command whose button asks to send at once: see
  // `promptAction`. A button's `data-chat-agent="agy"` picks agy for that Send.
  document.addEventListener('click', (event) => {
    // Only a button acts, and never a click on a link: see `promptSource`.
    const source = promptSource(event.target);
    if (!source) return;
    event.preventDefault();
    const action = promptAction(source.dataset.chatPrompt ?? '', { send: source.dataset.chatSend, agent: source.dataset.chatAgent });
    open(source);
    setAgent(action.agent);
    // A reply still being written would swallow a send, so a bare command waits in the box.
    if (action.send && !live) void send(action.text);
    else fill(action.text);
  });

  // "Ask about this": select text anywhere, on the page or in the transcript, and a button by the selection puts it
  // in the box as a quote (ask.js). It only fills the box: the question is typed, and Send is pressed, by the person.
  if (askButton) {
    let asked = null;
    let askTimer = null;

    const hideAsk = () => {
      askButton.hidden = true;
      asked = null;
    };

    /** A selection inside a field is the person editing it, not asking about it. */
    const inField = (node) => {
      const at = node instanceof Element ? node : node?.parentElement;
      return Boolean(at?.closest('input, textarea, [contenteditable=""], [contenteditable="true"]'));
    };

    const placeAsk = () => {
      askTimer = null;
      const selection = document.getSelection();
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) return hideAsk();
      const text = selection.toString();
      if (!worthAsking(text) || inField(selection.anchorNode) || inField(selection.focusNode)) return hideAsk();
      const range = selection.getRangeAt(selection.rangeCount - 1);
      const rects = range.getClientRects();
      const rect = rects.length ? rects[rects.length - 1] : range.getBoundingClientRect();
      if (!rect.width && !rect.height) return hideAsk();
      asked = { text, from: selection.anchorNode && drawer.contains(selection.anchorNode) ? 'chat' : 'page' };
      askButton.hidden = false;
      // Just under the end of the selection on a touch screen, clear of the selection handle; just above it with a
      // mouse.
      const touch = matchMedia('(pointer: coarse)').matches;
      const width = askButton.offsetWidth;
      const height = askButton.offsetHeight;
      const x = Math.min(Math.max(8, rect.right - width / 2), innerWidth - width - 8);
      let top = touch ? rect.bottom + 14 : rect.top - height - 8;
      if (top < 8) top = rect.bottom + 8;
      if (top + height > innerHeight - 8) top = Math.max(8, rect.top - height - 8);
      askButton.style.left = `${x}px`;
      askButton.style.top = `${top}px`;
    };

    const scheduleAsk = () => {
      if (askTimer) clearTimeout(askTimer);
      askTimer = setTimeout(placeAsk, 120);
    };

    document.addEventListener('selectionchange', scheduleAsk);
    addEventListener('scroll', () => { if (!askButton.hidden) scheduleAsk(); }, { capture: true, passive: true });
    addEventListener('resize', () => { if (!askButton.hidden) scheduleAsk(); });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !askButton.hidden) hideAsk();
    });
    // Pressing the button must not clear the selection it is about.
    askButton.addEventListener('pointerdown', (event) => event.preventDefault());
    askButton.addEventListener('mousedown', (event) => event.preventDefault());
    const ask = () => {
      if (!asked) return hideAsk();
      const { text, from } = asked;
      hideAsk();
      document.getSelection()?.removeAllRanges();
      open(askButton, false);
      fill(askText(text, from));
    };
    // iOS clears the selection on a tap before the click arrives, so a touch acts on its own touchend and the tap
    // never reaches the selection.
    askButton.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
    askButton.addEventListener('touchend', (event) => {
      event.preventDefault();
      ask();
    }, { passive: false });
    askButton.addEventListener('click', ask);
  }

  list.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    // Fold a long tool result open, or back.
    const more = target.closest('.chat-tool-more');
    if (more) {
      const tool = more.closest('.chat-tool');
      const out = tool?.querySelector('.chat-tool-out');
      if (tool && out) {
        const expanded = tool.dataset.expanded === '1';
        tool.dataset.expanded = expanded ? '0' : '1';
        out.classList.toggle('chat-clamped', expanded);
        const lines = (out.textContent ?? '').split('\n').length;
        more.textContent = expanded ? moreLabel(lines) : 'Show less';
      }
      return;
    }

    // The copy button on an assistant block copies the markdown it was written in.
    const button = target.closest('.chat-copy');
    if (!button) return;
    const block = button.closest('.chat-assistant');
    if (!block) return;
    const item = state.items[Number(block.dataset.key) - state.base];
    if (!item || item.kind !== 'assistant') return;
    const writing = navigator.clipboard?.writeText(item.text);
    if (!writing) {
      button.textContent = 'Copy failed';
      return;
    }
    void writing.then(
      () => {
        button.textContent = 'Copied';
        setTimeout(() => { button.textContent = 'Copy'; }, 1500);
      },
      () => { button.textContent = 'Copy failed'; },
    );
  });

  /**
   * Whether a keystroke belongs to a field on the page rather than to the drawer.
   *
   * The search box is a field where Ctrl+K may well mean something to the browser, so a shortcut pressed inside one
   * with text selected is left alone.
   */
  function inOwnField(target) {
    if (!(target instanceof HTMLElement)) return false;
    if (drawer.contains(target)) return false;
    if (target.isContentEditable) return true;
    if (!(target instanceof HTMLInputElement) && !(target instanceof HTMLTextAreaElement)) return false;
    return target.selectionStart !== target.selectionEnd;
  }

  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      if (inOwnField(event.target)) return;
      event.preventDefault();
      toggle(event.target instanceof HTMLElement ? event.target : null);
      return;
    }
    if (event.key !== 'Escape' || !isOpen()) return;
    close();
    event.preventDefault();
  });

  /**
   * Leaving the page.
   *
   * The reply keeps running on the server. This writes down the transcript and the run it is reading, together, so
   * the next page can pick the run up from the next event, then closes the connection so the server stops writing
   * to a page that is gone. No ending is written: the turn is not over. Only `pagehide`: it fires on every real
   * leave, including into the back forward cache.
   */
  function leaving() {
    if (left || !live) return;
    left = true;
    if (drawTimer) {
      clearTimeout(drawTimer);
      drawTimer = null;
    }
    save();
    aborter?.abort();
  }
  addEventListener('pagehide', leaving);

  /**
   * Pick up whatever the last page left: a run still going, or a message to offer again. Run on load and on a
   * return to a page the browser kept whole. The stored run is read by the caller before anything is drawn,
   * because every draw saves, and a save with nothing live clears it.
   */
  function resume(record) {
    if (record) {
      void attach(record);
      return;
    }
    put('session', KEY_RUN, null);
    const waiting = resendOffer(state, get('session', KEY_RESEND));
    if (waiting) offerResend(waiting);
    else put('session', KEY_RESEND, null);
  }

  // Back to a page the browser kept whole. Another page may have read more of the run, or held a whole new turn,
  // since this one was put away, so the transcript, the queue, and the run are read from storage again.
  addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    const record = readLiveRun(get('session', KEY_RUN));
    left = false;
    turn += 1;
    runId = null;
    aborter = null;
    state = restore();
    queue = restoreQueue(get('session', KEY_QUEUE));
    nodes = new Map();
    drawnEnd = 0;
    list.textContent = '';
    setLive(false);
    draw();
    resume(record);
  });

  // ---------------------------------------------------------------- opening state

  const pending = readLiveRun(get('session', KEY_RUN));

  // Reopening where it was left is not the same as opening it, so the caret stays where the browser put it and the
  // page is not taken over on every load.
  if (get('local', KEY_OPEN) === '1') open(openButton, false);
  else draw(true);
  drawQueue();
  grow();
  resume(pending);

  // ---------------------------------------------------------------- the page API (window.lwAgent)

  return {
    /** Open the drawer. */
    open() {
      open(null, true);
    },
    /** Whether the drawer is open. */
    isOpen,
    /** Close it, as a tap away does: focus stays where it is. */
    close() {
      if (isOpen()) close(false);
    },
    /**
     * Place `text` in the box, set the agent, focus the box. Never sends (rule 7). An empty box takes the text; one
     * with words in it keeps them and gets the text after a blank line. `onEnd({ ok })` is called once when the run
     * started by the next Send ends (done, error or stop).
     */
    put(text, { agent: which = 'claude', onEnd } = {}) {
      open(null, false);
      const held = box.value.trim();
      box.value = held ? `${box.value.replace(/\s+$/, '')}\n\n${text}` : text;
      setAgent(which);
      pendingEnd = typeof onEnd === 'function' ? onEnd : null;
      grow();
      box.focus();
      box.setSelectionRange(box.value.length, box.value.length);
    },
    /** Register `fn({ ok })` for the end of every run on this page. */
    onRunEnd(fn) {
      if (typeof fn === 'function') endListeners.push(fn);
    },
  };
}
